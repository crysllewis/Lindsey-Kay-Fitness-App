import {
  type User,
  type InsertUser,
  type Availability,
  type InsertAvailability,
  type Session,
  type InsertSession,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserTrainer(userId: string, trainerId: string): Promise<User>;
  getTrainers(): Promise<User[]>;
  getAllTrainers(): Promise<User[]>;
  getClients(): Promise<User[]>;
  getAllClients(): Promise<{ id: string; name: string; email: string }[]>;

  getAvailability(trainerId: string): Promise<Availability[]>;
  getAllAvailability(): Promise<Availability[]>;
  createAvailability(availability: InsertAvailability): Promise<Availability>;
  deleteAvailability(id: string): Promise<void>;

  getSessions(userId: string, role: string): Promise<Session[]>;
  getSessionsBySlot(trainerId: string, date: Date, startHour: number): Promise<Session[]>;
  createSession(session: InsertSession, status?: string): Promise<Session>;
  deleteSession(id: string): Promise<void>;
  getClientsByTrainer(trainerId: string): Promise<{ id: string; name: string; email: string; totalSessions: number; sessionType: number }[]>;
  getPendingRequests(trainerId: string): Promise<Session[]>;
  updateSessionStatus(id: string, status: string): Promise<Session>;
  updateUserSessionType(userId: string, sessionType: number): Promise<User>;
  updateClient(clientId: string, data: { name?: string; email?: string; sessionType?: number }): Promise<User>;
  transferClients(fromTrainerId: string, toTrainerId: string): Promise<void>;
  getSessionsInWeek(clientId: string, weekStart: Date, weekEnd: Date): Promise<Session[]>;
  cancelSession(id: string): Promise<void>;
}

const DEMO_TRAINER_ID = "demo-trainer-001";
const DEMO_CLIENT_ID = "demo-client-001";

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private availability: Map<string, Availability>;
  private sessions: Map<string, Session>;
  private demoSeeded: boolean = false;

  constructor() {
    this.users = new Map();
    this.availability = new Map();
    this.sessions = new Map();
  }

  async seedDemoData(): Promise<void> {
    if (this.demoSeeded) return;
    this.demoSeeded = true;

    const demoTrainer: User = {
      id: DEMO_TRAINER_ID,
      name: "Lindsey Kay",
      email: "demo.trainer@lindseykay.fitness",
      password: "demo",
      role: "trainer",
      trainerId: null,
      sessionType: null,
      createdAt: new Date(),
    };

    const demoClient: User = {
      id: DEMO_CLIENT_ID,
      name: "Alex Demo",
      email: "demo.client@lindseykay.fitness",
      password: "demo",
      role: "client",
      trainerId: DEMO_TRAINER_ID,
      sessionType: 3,
      createdAt: new Date(),
    };

    this.users.set(DEMO_TRAINER_ID, demoTrainer);
    this.users.set(DEMO_CLIENT_ID, demoClient);

    const days = [1, 2, 3, 4, 5];
    const hours = [9, 10, 11, 14, 15, 16, 17];
    
    days.forEach((day) => {
      hours.forEach((hour) => {
        const availId = `demo-avail-${day}-${hour}`;
        this.availability.set(availId, {
          id: availId,
          trainerId: DEMO_TRAINER_ID,
          dayOfWeek: day,
          startHour: hour,
          endHour: hour + 1,
          maxClients: 5,
          isActive: true,
        });
      });
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayDay = today.getDay();
    const daysUntilMonday = ((1 - todayDay) + 7) % 7 || 1;
    const daysUntilWednesday = ((3 - todayDay) + 7) % 7 || 3;
    const daysUntilFriday = ((5 - todayDay) + 7) % 7 || 5;

    const sessionDates = [
      { daysFromNow: daysUntilMonday, hour: 10, status: "approved" },
      { daysFromNow: daysUntilWednesday, hour: 14, status: "approved" },
      { daysFromNow: daysUntilFriday, hour: 11, status: "approved" },
    ];

    sessionDates.forEach((s, i) => {
      const sessionDate = new Date(today);
      sessionDate.setDate(today.getDate() + s.daysFromNow);
      const dateStr = sessionDate.toISOString().split("T")[0];
      
      const sessionId = `demo-session-${i}`;
      this.sessions.set(sessionId, {
        id: sessionId,
        trainerId: DEMO_TRAINER_ID,
        clientId: DEMO_CLIENT_ID,
        date: dateStr,
        startHour: s.hour,
        status: s.status,
        createdAt: new Date(),
      });
    });
  }

  getDemoUser(role: "trainer" | "client"): User | undefined {
    if (role === "trainer") return this.users.get(DEMO_TRAINER_ID);
    return this.users.get(DEMO_CLIENT_ID);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email.toLowerCase() === email.toLowerCase(),
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      id,
      name: insertUser.name,
      email: insertUser.email,
      password: insertUser.password,
      role: insertUser.role || "client",
      trainerId: insertUser.trainerId ?? null,
      sessionType: insertUser.sessionType ?? (insertUser.role === "client" ? 2 : null),
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserTrainer(userId: string, trainerId: string): Promise<User> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error("User not found");
    }
    user.trainerId = trainerId;
    this.users.set(userId, user);
    return user;
  }

  async getTrainers(): Promise<User[]> {
    return Array.from(this.users.values()).filter((u) => u.role === "trainer");
  }

  async getAllTrainers(): Promise<User[]> {
    return Array.from(this.users.values()).filter((u) => u.role === "trainer");
  }

  async getClients(): Promise<User[]> {
    return Array.from(this.users.values()).filter((u) => u.role === "client");
  }

  async getAllClients(): Promise<{ id: string; name: string; email: string }[]> {
    const clients = Array.from(this.users.values()).filter((u) => u.role === "client");
    return clients.map((c) => ({ id: c.id, name: c.name, email: c.email }));
  }

  async getAvailability(trainerId: string): Promise<Availability[]> {
    return Array.from(this.availability.values()).filter(
      (a) => a.trainerId === trainerId && a.isActive,
    );
  }

  async getAllAvailability(): Promise<Availability[]> {
    return Array.from(this.availability.values()).filter((a) => a.isActive);
  }

  async createAvailability(insertAvailability: InsertAvailability): Promise<Availability> {
    const id = randomUUID();
    const avail: Availability = {
      ...insertAvailability,
      id,
      maxClients: insertAvailability.maxClients || 5,
      isActive: true,
    };
    this.availability.set(id, avail);
    return avail;
  }

  async deleteAvailability(id: string): Promise<void> {
    const avail = this.availability.get(id);
    if (avail) {
      avail.isActive = false;
      this.availability.set(id, avail);
    }
  }

  async getSessions(userId: string, role: string): Promise<Session[]> {
    return Array.from(this.sessions.values()).filter((s) => {
      if (role === "trainer") {
        return s.trainerId === userId && s.status === "approved";
      }
      // Clients see all their sessions (pending, approved) but not cancelled/rejected
      return s.clientId === userId && ["pending", "approved"].includes(s.status);
    });
  }

  async getSessionsBySlot(trainerId: string, date: Date, startHour: number): Promise<Session[]> {
    const dateStr = date.toISOString().split("T")[0];
    return Array.from(this.sessions.values()).filter((s) => {
      const sessionDateStr = typeof s.date === "string"
        ? s.date.split("T")[0]
        : new Date(s.date).toISOString().split("T")[0];
      return (
        s.trainerId === trainerId &&
        sessionDateStr === dateStr &&
        s.startHour === startHour &&
        ["pending", "approved"].includes(s.status)
      );
    });
  }

  async createSession(insertSession: InsertSession, status: string = "pending"): Promise<Session> {
    const id = randomUUID();
    const session: Session = {
      ...insertSession,
      id,
      status,
      createdAt: new Date(),
    };
    this.sessions.set(id, session);
    return session;
  }

  async getPendingRequests(trainerId: string): Promise<Session[]> {
    return Array.from(this.sessions.values()).filter(
      (s) => s.trainerId === trainerId && s.status === "pending"
    );
  }

  async updateSessionStatus(id: string, status: string): Promise<Session> {
    const session = this.sessions.get(id);
    if (!session) {
      throw new Error("Session not found");
    }
    session.status = status;
    this.sessions.set(id, session);
    return session;
  }

  async deleteSession(id: string): Promise<void> {
    const session = this.sessions.get(id);
    if (session) {
      session.status = "cancelled";
      this.sessions.set(id, session);
    }
  }

  async getClientsByTrainer(trainerId: string): Promise<{ id: string; name: string; email: string; totalSessions: number; sessionType: number }[]> {
    const assignedClients = Array.from(this.users.values()).filter(
      (u) => u.role === "client" && u.trainerId === trainerId
    );

    const sessions = Array.from(this.sessions.values()).filter(
      (s) => s.trainerId === trainerId && s.status === "approved"
    );

    const clientSessionCounts = new Map<string, number>();
    sessions.forEach((s) => {
      const count = clientSessionCounts.get(s.clientId) || 0;
      clientSessionCounts.set(s.clientId, count + 1);
    });

    return assignedClients.map((client) => ({
      id: client.id,
      name: client.name,
      email: client.email,
      totalSessions: clientSessionCounts.get(client.id) || 0,
      sessionType: client.sessionType ?? 2,
    }));
  }

  async updateUserSessionType(userId: string, sessionType: number): Promise<User> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error("User not found");
    }
    user.sessionType = sessionType;
    this.users.set(userId, user);
    return user;
  }

  async updateClient(clientId: string, data: { name?: string; email?: string; sessionType?: number }): Promise<User> {
    const user = this.users.get(clientId);
    if (!user) {
      throw new Error("User not found");
    }
    if (data.name !== undefined) user.name = data.name;
    if (data.email !== undefined) user.email = data.email;
    if (data.sessionType !== undefined) user.sessionType = data.sessionType;
    this.users.set(clientId, user);
    return user;
  }

  async transferClients(fromTrainerId: string, toTrainerId: string): Promise<void> {
    for (const [id, user] of this.users.entries()) {
      if (user.role === "client" && user.trainerId === fromTrainerId) {
        user.trainerId = toTrainerId;
        this.users.set(id, user);
      }
    }
    for (const [id, session] of this.sessions.entries()) {
      if (session.trainerId === fromTrainerId && ["pending", "approved"].includes(session.status)) {
        const sessionDate = new Date(session.date);
        if (sessionDate >= new Date()) {
          session.trainerId = toTrainerId;
          this.sessions.set(id, session);
        }
      }
    }
  }

  async getSessionsInWeek(clientId: string, weekStart: Date, weekEnd: Date): Promise<Session[]> {
    const startStr = weekStart.toISOString().split("T")[0];
    const endStr = weekEnd.toISOString().split("T")[0];
    return Array.from(this.sessions.values()).filter((s) => {
      if (s.clientId !== clientId) return false;
      if (!["pending", "approved"].includes(s.status)) return false;
      const sessionDateStr = typeof s.date === "string"
        ? s.date.split("T")[0]
        : new Date(s.date).toISOString().split("T")[0];
      return sessionDateStr >= startStr && sessionDateStr <= endStr;
    });
  }

  async cancelSession(id: string): Promise<void> {
    const session = this.sessions.get(id);
    if (session) {
      session.status = "cancelled";
      this.sessions.set(id, session);
    }
  }
}

export const storage = new MemStorage();
