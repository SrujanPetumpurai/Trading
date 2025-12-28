import {Client} from 'pg'
import {createClient} from 'redis'

const pgClient = new Client({
    connectionString:process.env.DATABASE_URL,
    ssl:{
        rejectUnauthorized:false
    }
})

pgClient.connect();


async function main(){
    const redisClient = createClient();
    redisClient.connect()
    console.log("Connected to redis(db)!");

    while(true){
        const response = await redisClient.rPop("db_processor" as string)
        if(!response){
            
        }else{
            const data = JSON.parse(response);
            if(data.type==="TRADE_ADDED"){
                const price = Number(data.data.price);
                const volume = Number(data.data.quantity);
                const timestamp = new Date(data.data.timestamp);
                const query = 'INSERT INTO tata_prices (time, price,volume) VALUES ($1, $2,$3)';
                const values = [timestamp,price,volume]
                await  pgClient.query(query,values)
            }

        }

    }
}