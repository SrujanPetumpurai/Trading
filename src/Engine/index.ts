import {RedisManager} from '@/lib/RedisManager'
import {Engine} from './trade/Engine'

async function main(){
    const engine = new Engine();
    const redisInstance = RedisManager.getInstance();

    while(true){
        const response = await redisInstance.popMessage('messages')
        if(!response){
            console.log('no messages found in the que')
        }else{
            engine.process(JSON.parse(response))
        }
    }
}
