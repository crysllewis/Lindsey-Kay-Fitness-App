import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { storage } from "./storage";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function getNextDates(dayOfWeek: number, weeks: number = 4): Date[] {
  const dates: Date[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < weeks * 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    if (date.getDay() === dayOfWeek) {
      dates.push(date);
    }
  }
  return dates;
}

function getWeekBounds(date: Date): { weekStart: Date; weekEnd: Date } {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const dayOfWeek = d.getDay();
  const weekStart = new Date(d);
  weekStart.setDate(d.getDate() - dayOfWeek);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);
  return { weekStart, weekEnd };
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { name, email, password, role, trainerId } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({ message: "Name, email, and password are required" });
      }

      // Clients must select a trainer
      if (role === "client" && !trainerId) {
        return res.status(400).json({ message: "Please select your trainer" });
      }

      const existing = await storage.getUserByEmail(email);
      if (existing) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const user = await storage.createUser({ 
        name, 
        email, 
        password, 
        role: role || "client",
        trainerId: role === "client" ? trainerId : null,
      });
      res.json({ id: user.id, name: user.name, email: user.email, role: user.role, trainerId: user.trainerId });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get all trainers (for clients to select during registration)
  app.get("/api/trainers", async (req, res) => {
    try {
      const trainers = await storage.getAllTrainers();
      res.json(trainers.map(t => ({ id: t.id, name: t.name, email: t.email })));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Update client's trainer
  app.put("/api/user/:userId/trainer", async (req, res) => {
    try {
      const { userId } = req.params;
      const { trainerId } = req.body;

      if (!trainerId) {
        return res.status(400).json({ message: "Trainer ID is required" });
      }

      const trainer = await storage.getUser(trainerId);
      if (!trainer || trainer.role !== "trainer") {
        return res.status(404).json({ message: "Trainer not found" });
      }

      const user = await storage.updateUserTrainer(userId, trainerId);
      res.json({ id: user.id, name: user.name, email: user.email, role: user.role, trainerId: user.trainerId });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      const user = await storage.getUserByEmail(email);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      res.json({ id: user.id, name: user.name, email: user.email, role: user.role, trainerId: user.trainerId, sessionType: user.sessionType });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/auth/demo", async (req, res) => {
    try {
      const { role } = req.body;
      if (!role || !["trainer", "client"].includes(role)) {
        return res.status(400).json({ message: "Role must be 'trainer' or 'client'" });
      }

      await storage.seedDemoData();
      const user = storage.getDemoUser(role);
      
      if (!user) {
        return res.status(500).json({ message: "Failed to load demo user" });
      }

      res.json({ 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        role: user.role,
        trainerId: user.trainerId,
        sessionType: user.sessionType,
        isDemo: true 
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get raw trainer availability (for scheduling UI)
  app.get("/api/trainer/raw-availability/:trainerId", async (req, res) => {
    try {
      const { trainerId } = req.params;
      const availability = await storage.getAvailability(trainerId);
      res.json(availability);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/trainer/schedule/:trainerId", async (req, res) => {
    try {
      const { trainerId } = req.params;
      const availability = await storage.getAvailability(trainerId);

      const scheduleByDay = new Map<number, any>();

      for (const avail of availability) {
        if (!scheduleByDay.has(avail.dayOfWeek)) {
          scheduleByDay.set(avail.dayOfWeek, {
            dayOfWeek: avail.dayOfWeek,
            dayName: DAYS[avail.dayOfWeek],
            slots: [],
          });
        }

        const daySchedule = scheduleByDay.get(avail.dayOfWeek);
        const dates = getNextDates(avail.dayOfWeek, 1);

        for (let hour = avail.startHour; hour < avail.endHour; hour++) {
          const sessionsForSlot = dates.length > 0
            ? await storage.getSessionsBySlot(trainerId, dates[0], hour)
            : [];

          const clients = await Promise.all(
            sessionsForSlot.map(async (s) => {
              const client = await storage.getUser(s.clientId);
              return { id: s.clientId, name: client?.name || "Unknown", sessionId: s.id };
            })
          );

          daySchedule.slots.push({
            id: `${avail.id}-${hour}`,
            hour,
            clients,
            maxClients: avail.maxClients,
          });
        }
      }

      const schedule = Array.from(scheduleByDay.values()).sort(
        (a, b) => a.dayOfWeek - b.dayOfWeek
      );

      res.json(schedule);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/trainer/clients/:trainerId", async (req, res) => {
    try {
      const { trainerId } = req.params;
      const clients = await storage.getClientsByTrainer(trainerId);
      res.json(clients);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/trainer/create-client", async (req, res) => {
    try {
      const { name, email, password, trainerId, sessionType, scheduledSlots } = req.body;

      if (!name || !email || !password || !trainerId) {
        return res.status(400).json({ message: "Name, email, password, and trainerId are required" });
      }

      const clientSessionType = sessionType === 3 ? 3 : 2;

      if (scheduledSlots && scheduledSlots.length > clientSessionType) {
        return res.status(400).json({ 
          message: `A ${clientSessionType}X client can only have ${clientSessionType} sessions per week` 
        });
      }

      const existing = await storage.getUserByEmail(email);
      if (existing) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const trainer = await storage.getUser(trainerId);
      if (!trainer || trainer.role !== "trainer") {
        return res.status(404).json({ message: "Trainer not found" });
      }

      const user = await storage.createUser({
        name,
        email,
        password,
        role: "client",
        trainerId,
        sessionType: clientSessionType,
      });

      if (scheduledSlots && Array.isArray(scheduledSlots) && scheduledSlots.length > 0) {
        for (const slot of scheduledSlots) {
          const { dayOfWeek, hour } = slot;
          const dates = getNextDates(dayOfWeek, 4);
          for (const date of dates) {
            await storage.createSession({
              trainerId,
              clientId: user.id,
              date: date.toISOString().split("T")[0],
              startHour: hour,
            }, "approved");
          }
        }
      }

      res.json({ id: user.id, name: user.name, email: user.email, role: user.role, trainerId: user.trainerId, sessionType: user.sessionType });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/trainer/update-client/:clientId", async (req, res) => {
    try {
      const { clientId } = req.params;
      const { name, email, sessionType } = req.body;

      const client = await storage.getUser(clientId);
      if (!client || client.role !== "client") {
        return res.status(404).json({ message: "Client not found" });
      }

      if (email && email !== client.email) {
        const existing = await storage.getUserByEmail(email);
        if (existing && existing.id !== clientId) {
          return res.status(400).json({ message: "Email already in use by another account" });
        }
      }

      const validSessionType = sessionType === 3 ? 3 : sessionType === 2 ? 2 : undefined;

      const updated = await storage.updateClient(clientId, {
        name: name || undefined,
        email: email || undefined,
        sessionType: validSessionType,
      });

      res.json({ id: updated.id, name: updated.name, email: updated.email, sessionType: updated.sessionType });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get all clients (for trainer to add to sessions)
  app.get("/api/clients", async (req, res) => {
    try {
      const clients = await storage.getAllClients();
      res.json(clients);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/client/sessions/:clientId", async (req, res) => {
    try {
      const { clientId } = req.params;
      const sessions = await storage.getSessions(clientId, "client");

      const enrichedSessions = await Promise.all(
        sessions.map(async (s) => {
          const trainer = await storage.getUser(s.trainerId);
          return {
            id: s.id,
            trainerId: s.trainerId,
            trainerName: trainer?.name || "Unknown",
            date: s.date,
            startHour: s.startHour,
            status: s.status,
          };
        })
      );

      res.json(enrichedSessions);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get client's recurring sessions (unique day/hour combinations)
  app.get("/api/client/recurring-sessions/:clientId", async (req, res) => {
    try {
      const { clientId } = req.params;
      const sessions = await storage.getSessions(clientId, "client");
      
      // Get unique day/hour combinations from future sessions
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const recurringMap = new Map<string, { dayOfWeek: number; startHour: number }>();
      
      for (const session of sessions) {
        const sessionDate = new Date(session.date);
        if (sessionDate >= today && session.status === "approved") {
          const dayOfWeek = sessionDate.getDay();
          const key = `${dayOfWeek}-${session.startHour}`;
          if (!recurringMap.has(key)) {
            recurringMap.set(key, { dayOfWeek, startHour: session.startHour });
          }
        }
      }
      
      res.json(Array.from(recurringMap.values()));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Update client's recurring sessions
  app.put("/api/client/:clientId/recurring-sessions", async (req, res) => {
    try {
      const { clientId } = req.params;
      const { trainerId, slots } = req.body;
      
      if (!trainerId || !slots) {
        return res.status(400).json({ message: "trainerId and slots are required" });
      }
      
      // Get current future sessions for this client
      const currentSessions = await storage.getSessions(clientId, "client");
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Cancel all future approved sessions for this client with this trainer
      for (const session of currentSessions) {
        const sessionDate = new Date(session.date);
        if (sessionDate >= today && session.trainerId === trainerId && session.status === "approved") {
          await storage.cancelSession(session.id);
        }
      }
      
      // Create new sessions for the selected slots (next 4 weeks)
      for (const slot of slots) {
        const { dayOfWeek, hour } = slot;
        const dates = getNextDates(dayOfWeek, 4);
        for (const date of dates) {
          await storage.createSession({
            trainerId,
            clientId,
            date: date.toISOString().split("T")[0],
            startHour: hour,
            status: "approved",
            bookedBy: "trainer",
          });
        }
      }
      
      res.json({ success: true, message: "Schedule updated" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/availability", async (req, res) => {
    try {
      const filterTrainerId = req.query.trainerId as string | undefined;
      const filterClientId = req.query.clientId as string | undefined;
      const allAvailability = await storage.getAllAvailability();
      const filtered = filterTrainerId 
        ? allAvailability.filter(a => a.trainerId === filterTrainerId)
        : allAvailability;
      const slots: any[] = [];

      let clientSessionType: number | null = null;
      const weekSessionCounts = new Map<string, number>();

      if (filterClientId) {
        const client = await storage.getUser(filterClientId);
        clientSessionType = client?.sessionType ?? 2;
      }

      for (const avail of filtered) {
        const trainer = await storage.getUser(avail.trainerId);
        const dates = getNextDates(avail.dayOfWeek, 4);

        for (const date of dates) {
          if (date < new Date()) continue;

          const dateStr = date.toISOString().split("T")[0];

          if (filterClientId && clientSessionType !== null) {
            const { weekStart, weekEnd } = getWeekBounds(date);
            const weekKey = weekStart.toISOString().split("T")[0];

            if (!weekSessionCounts.has(weekKey)) {
              const weekSessions = await storage.getSessionsInWeek(filterClientId, weekStart, weekEnd);
              weekSessionCounts.set(weekKey, weekSessions.length);
            }

            if (weekSessionCounts.get(weekKey)! >= clientSessionType) {
              continue;
            }
          }

          for (let hour = avail.startHour; hour < avail.endHour; hour++) {
            const sessionsForSlot = await storage.getSessionsBySlot(
              avail.trainerId,
              date,
              hour
            );

            const approvedSessions = sessionsForSlot.filter(s => s.status === "approved");

            if (filterClientId) {
              const clientAlreadyBooked = approvedSessions.some(s => s.clientId === filterClientId);
              if (clientAlreadyBooked) continue;
            }

            const spotsLeft = avail.maxClients - approvedSessions.length;
            if (spotsLeft > 0) {
              slots.push({
                id: avail.id,
                trainerId: avail.trainerId,
                trainerName: trainer?.name || "Unknown",
                date: dateStr,
                dayOfWeek: date.getDay(),
                startHour: hour,
                spotsLeft,
                maxClients: avail.maxClients,
              });
            }
          }
        }
      }

      slots.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      res.json(slots);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/availability", async (req, res) => {
    try {
      const { trainerId, dayOfWeek, startHour, endHour, maxClients } = req.body;

      if (trainerId === undefined || dayOfWeek === undefined || startHour === undefined || endHour === undefined) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      const availability = await storage.createAvailability({
        trainerId,
        dayOfWeek,
        startHour,
        endHour,
        maxClients: maxClients || 4,
      });

      res.json(availability);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/availability/:id", async (req, res) => {
    try {
      await storage.deleteAvailability(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/sessions", async (req, res) => {
    try {
      const { trainerId, clientId, date, startHour, bookedBy } = req.body;

      if (!trainerId || !clientId || !date || startHour === undefined) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      const sessionDate = new Date(date);
      const existingSessions = await storage.getSessionsBySlot(
        trainerId,
        sessionDate,
        startHour
      );

      const trainerAvail = (await storage.getAvailability(trainerId)).find(
        (a) => a.dayOfWeek === sessionDate.getDay() && startHour >= a.startHour && startHour < a.endHour
      );

      if (!trainerAvail) {
        return res.status(400).json({ message: "Trainer not available at this time" });
      }

      const approvedSessions = existingSessions.filter(s => s.status === "approved");
      if (approvedSessions.length >= trainerAvail.maxClients) {
        return res.status(400).json({ message: "This time slot is full" });
      }

      const alreadyBooked = existingSessions.find((s) => s.clientId === clientId && ["pending", "approved"].includes(s.status));
      if (alreadyBooked) {
        return res.status(400).json({ message: "You already have a session at this time" });
      }

      const client = await storage.getUser(clientId);
      const sessionType = client?.sessionType ?? 2;
      
      const { weekStart, weekEnd } = getWeekBounds(sessionDate);
      const weekSessions = await storage.getSessionsInWeek(clientId, weekStart, weekEnd);
      const activeWeekSessions = weekSessions.filter(s => ["pending", "approved"].includes(s.status));

      if (activeWeekSessions.length >= sessionType) {
        return res.status(400).json({ 
          message: `Weekly limit reached. ${sessionType}X clients can only have ${sessionType} sessions per week (Sun-Sat).` 
        });
      }

      const dateStr = sessionDate.toISOString().split("T")[0];
      
      const session = await storage.createSession({
        trainerId,
        clientId,
        date: dateStr,
        startHour,
      }, "approved");

      res.json(session);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get pending requests for a trainer
  app.get("/api/trainer/requests/:trainerId", async (req, res) => {
    try {
      const { trainerId } = req.params;
      const requests = await storage.getPendingRequests(trainerId);
      
      const enrichedRequests = await Promise.all(
        requests.map(async (s) => {
          const client = await storage.getUser(s.clientId);
          return {
            id: s.id,
            clientId: s.clientId,
            clientName: client?.name || "Unknown",
            clientEmail: client?.email || "",
            date: s.date,
            startHour: s.startHour,
            status: s.status,
            createdAt: s.createdAt,
          };
        })
      );

      res.json(enrichedRequests);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Approve or reject a session request
  app.patch("/api/sessions/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Status must be 'approved' or 'rejected'" });
      }

      const session = await storage.updateSessionStatus(id, status);
      res.json(session);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/sessions/:id", async (req, res) => {
    try {
      await storage.deleteSession(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/trainer/transfer-clients", async (req, res) => {
    try {
      const { fromTrainerId, toTrainerId } = req.body;

      if (!fromTrainerId || !toTrainerId) {
        return res.status(400).json({ message: "Both fromTrainerId and toTrainerId are required" });
      }

      const fromTrainer = await storage.getUser(fromTrainerId);
      const toTrainer = await storage.getUser(toTrainerId);

      if (!fromTrainer || fromTrainer.role !== "trainer") {
        return res.status(404).json({ message: "Source trainer not found" });
      }
      if (!toTrainer || toTrainer.role !== "trainer") {
        return res.status(404).json({ message: "Destination trainer not found" });
      }

      await storage.transferClients(fromTrainerId, toTrainerId);
      res.json({ success: true, message: `All clients transferred to ${toTrainer.name}` });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/client/week-sessions/:clientId", async (req, res) => {
    try {
      const { clientId } = req.params;
      const dateStr = req.query.date as string;
      const date = dateStr ? new Date(dateStr) : new Date();
      const { weekStart, weekEnd } = getWeekBounds(date);
      const sessions = await storage.getSessionsInWeek(clientId, weekStart, weekEnd);
      const activeSessions = sessions.filter(s => ["pending", "approved"].includes(s.status));
      
      const client = await storage.getUser(clientId);
      const sessionType = client?.sessionType ?? 2;

      res.json({
        sessions: activeSessions.length,
        max: sessionType,
        remaining: Math.max(0, sessionType - activeSessions.length),
        weekStart: weekStart.toISOString(),
        weekEnd: weekEnd.toISOString(),
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
