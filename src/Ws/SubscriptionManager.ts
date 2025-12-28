import { RedisClientType,createClient } from "redis";
import { UserManager } from "./userManager";
export class SubscriptionManager {
  private static instance: SubscriptionManager;
  private subscriptions:Map<string,string[]>= new Map();
  private reverseSubscriptions:Map<string,string[]> = new Map();
  private redisClient:RedisClientType;
  
  private constructor(){
    this.redisClient = createClient();
    this.redisClient.connect();
  }

  public static getInstance(){
    if(!this.instance){
      this.instance = new SubscriptionManager();
    }
    return this.instance
  }

  public susbcribe(userId:string,subscription:string){
    if(this.subscriptions.get(userId)?.includes(subscription)){
      return
    }
    this.subscriptions.set(userId,(this.subscriptions.get)||[]).concat(subscription);
    this.reverseSubscriptions.set(subscription,(this.reverseSubscriptions.get(subscription))||[]).concat(userId);
    if(this.reverseSubscriptions.get(subscription)?.length()===1){
      this.redisClient.susbscribe(subscription,this.redisCallbackHandler);
    }
  }

  private redisCallbackHandler(message:string,channel:string){
    const parsedMessage = JSON.parse(message);
    this.reverseSubscriptions.get(channel)?.forEach(s=>UserManager.getInstance().getUser(s).emit(parsedMessage))
  }
  public unsubscribe(userId:string,subscription:string){
    const subscriptions = this.subscriptions.get(userId);
    if(subscriptions){
     this.subscriptions.set(userId,subscriptions.filter(s=>s!==subscription)) 
    }
    const users = this.reverseSubscriptions.get(subscription);
    if(users){
    this.reverseSubscriptions.set(subscription,users.filter(u=>u!==userId));
    if(this.reverseSubscriptions.get(subscription).length===0){
      this.reverseSubscriptions.delete(subscription);
      this.redisClient.unsubscribe(subscription)
    }
    }
    
  
  }

  userLeft(userId:string){
    const subs = this.subscriptions.get(userId);
    if(subs){
    subs.forEach(s=>this.unsubscribe(userId,s))
    }
    else{
      console.log("no user found")
      return 
    }

  }
  
}