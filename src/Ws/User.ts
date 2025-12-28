import { WebSocket } from 'ws';
import { SubscriptionManager } from './SubscriptionManager';
import type { subscriptionMethod } from './types';
export class User {
    private id:string
    private ws:WebSocket

    constructor(  id: string, ws: WebSocket) {
      this.id = id;
      this.ws = ws;
      this.addListeners();
    }

    public emit(message:string){
      this.ws.send(JSON.stringify(message))
    }

     private subscriptions: string[] = [];

    public subscribe(subscription: string) {
        this.subscriptions.push(subscription);
    }

    public unsubscribe(subscription: string) {
        this.subscriptions = this.subscriptions.filter(s => s !== subscription);
    }


    private addListeners() {
      this.ws.on('message', (message: string) => {
        const parsedMessage: { method: subscriptionMethod; params: string[] } = JSON.parse(message);
         console.log(`Received message from user ${this.id}:`, parsedMessage);
         if(parsedMessage.method === 'SUBSCRIBE'){
          parsedMessage.params.forEach(s=>SubscriptionManager.getInstance().subscribe(this.id,s))
        }
        if(parsedMessage.method === 'UNSUBSCRIBE'){ 
          parsedMessage.params.forEach(s=>SubscriptionManager.getInstance().unsubscribe(this.id,s))
          }
        });
    }
}