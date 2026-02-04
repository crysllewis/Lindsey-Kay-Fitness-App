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
  getClientsByTrainer(trainerId: string): Promise<{ id: string; name: string; email: string; totalSessions: number }[]>;
  getPendingRequests(trainerId: string): Promise<Session[]>;
  updateSessionStatus(id: string, status: string): Promise<Session>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private availability: Map<string, Availability>;
  private sessions: Map<string, Session>;

  constructor() {
    this.users = new Map();
    this.availability = new Map();
    this.sessions = new Map();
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
      createdAt: new Date(),
    };
    this.users.set(id, user);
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
      maxClients: insertAvailability.maxClients || 4,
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
      const sessionDateStr = new Date(s.date).toISOString().split("T")[0];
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

  async getClientsByTrainer(trainerId: string): Promise<{ id: string; name: string; email: string; totalSessions: number }[]> {
    // Get all clients assigned to this trainer
    const assignedClients = Array.from(this.users.values()).filter(
      (u) => u.role === "client" && u.trainerId === trainerId
    );

    // Count sessions for each client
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
    }));
  }
}

export const storage = new MemStorage();
