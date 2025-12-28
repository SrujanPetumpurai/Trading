import { RedisClientType,createClient } from "redis"


export class RedisManager{
    private static instance:RedisManager;
    private client:RedisClientType;
    private publisher:RedisClientType;

    private constructor(){
        this.client = createClient();
        this.client.connect()
        this.publisher = createClient();
        this.publisher.connect()
        console.log("Connections established")
    }

    public static getInstance(){
        if(!this.instance){
            this.instance = new RedisManager();
        }
        return this.instance;
    }

    public async popMessage(queue:string):Promise<string|null>{
        return this.client.rPop(queue);
    }
    
    public sendAndAwait(message: MessageToEngine) {
        return new Promise<MessageFromOrderbook>((resolve) => {
            const id = this.getRandomClientId();
            this.client.subscribe(id, (message) => {
                this.client.unsubscribe(id);
                resolve(JSON.parse(message));
            });
            this.publisher.lPush("messages", JSON.stringify({ clientId: id, message }));
        });
    }

    public getRandomClientId() {
        return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    }

    public sendToApi(clientId:string,message:MessageToApi){
        this.publisher.publish(clientId,JSON.stringify(message));
    }
}