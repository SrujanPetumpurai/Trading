import { User } from './User';
import { SubscriptionManager } from './SubscriptionManager';
import type { WebSocket } from 'ws';
export class UserManager {
  private users: Map<string, User>;
  private static instance:UserManager;
  constructor() {
    this.users = new Map<string, User>();
  }

  public static getInstance(){
    if(!this.instance){
      this.instance = new UserManager();
    }
    return this.instance
  }
  private addUser(ws:WebSocket) {
    const id = this.getRandomId();
    const user = new User(id, ws);
    this.users.set(id, user);
    this.registerOnclose(id,ws)
    return user;
  }

   private registerOnclose(id:any,ws:WebSocket){
      ws.on('close',()=>{
        this.users.delete(id);
        SubscriptionManager.getInstance().userLeft(id);
      })
    }

 
  private getRandomId() {
        return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    }

  public getUser(id: string){
    return this.users.get(id);
  }

}