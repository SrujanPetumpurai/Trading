import { OrderBook,Order,Fill} from "./Orderbook";
import { RedisManager } from "@/lib/RedisManager";
import { CREATE_ORDER, CANCEL_ORDER, GET_DEPTH, GET_OPEN_ORDERS } from "@/app/types/type";
import fs from 'fs'

export const BASE_CURRENCY = "INR"; 

interface Balance {
    available:number;
    locked:number;
}

type UserBalance = {
    [key:string]:Balance;
}

export class Engine{
    private orderBooks:OrderBook[] = [];
    private balances:Map<string,UserBalance> = new Map();

    constructor(){
        let snapshot = null;
        try{
            if(process.env.WITH_SNAPSHOT){
                snapshot = fs.readFileSync('./snapshot.json')

            }
        }catch(e){
            console.log("No snapshot found")
        }

        if(snapshot){
            let snapshotSnapshot = JSON.parse(snapshot.toString());
            this.orderBooks = snapshotSnapshot.orderBooks.map((o:any)=>{
                new OrderBook(o.bids,o.asks,o.baseAsset,o.lastTradeId,o.currentPrice)
            })
            this.balances = new Map(snapshotSnapshot.balances);
        }else{
            this.orderBooks = [new OrderBook([],[],'TATA',0,0)];
            this.setBaseBalances();
        }
        setInterval(()=>{
            this.saveSnapShot();
        },1000*3)
    }

    process({message,clientId}:any){
        switch(message.type){
            case CREATE_ORDER:
                try{
                    const {executedQty,fills,orderId} = this.createOrder(message.data.side, message.data.market, message.data.price, message.data.quantity, message.data.userId);
                    RedisManager.getInstance().sendToApi(clientId,{
                        type:"ORDER_PLACED",
                        payload:{
                            orderId,
                            executedQty,
                            fills
                        }
                    })
                }catch(e){
                    console.log(e);
                    RedisManager.getInstance().sendToApi(clientId,{
                        type:"ORDER_CANCELED",
                        payload:{
                            orderId:'',
                            executedQty:0,
                            fills:0
                        }
                    })
                }
                break;

                case CANCEL_ORDER:
                    try{
                        const orderId = message.data.userId
                        const market = message.data.market
                        const orderBook = this.orderBooks.find(o=>o.ticker()==market);
                        if(!orderBook){
                            throw new Error("Orderbook not found")
                        }
                        const order = orderBook.asks.find(o=>o.orderId ==orderId) || orderBook.bids.find(o=>o.orderId == orderId);
                        if(!order){
                            throw new Error("Order not found!")
                        }
                        if(order.side =='buy'){
                            const index = orderBook.bids.findIndex(o=>o.orderId = orderId);
                            orderBook.bids.splice(index,1);
                            const leftPrice = (order.quantity-order.filled)*order.price;
                            this.balances.get(order.userId)[orderBook.quoteAsset].available += leftPrice;
                            this.balances.get(order.userId)[orderBook.quoteAsset].locked -= leftPrice;
                            
                        }
                        else{
                            const index = orderBook.asks.findIndex(o=>o.orderId ==orderId)
                            orderBook.asks.splice(index,1);
                            const leftQuantity = (order.quantity-order.filled) ;
                            this.balances.get(order.userId)[baseAsset].available +=leftQuantity;
                            this.balances.get(order.userId)[baseAsset].locked -+ leftQuantity;
                        }
                        RedisManager.getInstance().sendToApi(clientId,{
                            type:"ORDER_CANCELED",
                            payload:{
                                orderId,
                                executedQty:order.filled,
                                remainingQty:order.quantity-order.filled
                            }
                        })
                    }catch(e){
                        console.log(e)
                        console.log("failed to cancel the order.")
                    }
                    break;
                case GET_OPEN_ORDERS:
                    try{
                        const openOrderBook = this.orderBooks.find(o=>o.ticker()==message.data.market);
                        if(!openOrderBook){
                            throw new Error("No OrderBook found");
                        }
                        const openOrders = openOrderBook.getOpenOrders(message.data.userId);
                        RedisManager.getInstance().sendToApi(clientId,{
                            type:"OPEN_ORDERS",
                            payload:openOrders
                        })
                    }catch(e){
                        console.log(e);
                        console.log("Error while trying to get openOrders.")
                    }
                    break;

                case GET_DEPTH:
                try {
                    const market = message.data.market;
                    const orderbook = this.orderBooks.find(o => o.ticker() === market);
                    if (!orderbook) {
                        throw new Error("No orderbook found");
                    }
                    RedisManager.getInstance().sendToApi(clientId, {
                        type: "DEPTH",
                        payload: orderbook.getDepth()
                    });
                } catch (e) {
                    console.log(e);
                    RedisManager.getInstance().sendToApi(clientId, {
                        type: "DEPTH",
                        payload: {
                            bids: [],
                            asks: []
                        }
                    });
                }
                break;
            
        }
    }
    
    saveSnapShot(){
          const snapshotSnapshot = {
            orderBooks:this.orderBooks.map((o:any)=> o.getSnapShot() ),
            balances:  Array.from(this.balances.entries())
        }
        fs.writeFileSync("./snapshot.json", JSON.stringify(snapshotSnapshot));
    }

    addOrderBook(orderBook:OrderBook){
        this.orderBooks.push(orderBook);
    }
    createOrder(side:'buy'|'sell',market:string,price:string,quantity:string,userId:string){
        const orderBook = this.orderBooks.find(o=>o.ticker()==market);
        if(!orderBook){
            throw new Error("No orderBook found")
        }
        const baseAsset = market.split("_")[0];
        const quoteAsset = market.split("_")[1];

        this.checkAndLockFunds(baseAsset,quoteAsset,side,quantity,price,userId);

        const order:Order={
            price:Number(price),
            quantity:Number(quantity),
            filled:0,
            orderId: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
            side,
            userId
        }

        const {executedQty,fills} = orderBook.addOrder(order);
        this.updateBalance(userId,baseAsset,quoteAsset,side,fills);
        return {executedQty,fills,orderId:order.orderId};
    }

    updateBalance(userId:string,baseAsset:string,quoteAsset:string,side:'buy'|'sell',fills:Fill[]){
        if(side=='buy'){
            fills.forEach(f=>{
                this.balances.get(f.makerId)?.[quoteAsset]?.available += (f.qty*f.price);
                this.balances.get(f.makerId)?.[baseAsset]?.locked -= (f.qty);
                this.balances.get(userId)?.[baseAsset]?.available += (f.qty);
                this.balances.get(userId)?.[quoteAsset]?.locked -= (f.qty *f.price);
                
            })
        }else{
            fills.forEach(f=>{
                    this.balances.get(f.makerId)?.[quoteAsset]?.locked -= (f.qty*f.price);
                    this.balances.get(f.makerId)?.[baseAsset]?.available += (f.qty);
                    this.balances.get(userId)?.[baseAsset]?.locked -= (f.qty);
                    this.balances.get(userId)?.[quoteAsset]?.available += (f.qty*f.price);

            })
        }
    }



    checkAndLockFunds(baseAsset:string,quoteAsset:string,side:"buy"|"sell",quantity:string,price:string,userId:string){
        //@ts-ignore
        if(side=='buy'){
            if( (this.balances.get(userId)?.[quoteAsset]?.available) < Number(quantity)*Number(price) ){
                throw new Error("Insuficient funds")
            }
            else{
                this.balances.get(userId)[quoteAsset].available -= Number(quantity)*Number(price) 
                this.balances.get(userId)[quoteAsset].locked += Number(quantity)*Number(price)
            }
        }else{
            if((this.balances.get(userId)?.[baseAsstet]?.available)<Number(quantity)){
                throw new Error("Insufficient funds");
            }
            else{
                this.balances.get(userId)[baseAsset].available -= Number(quantity)
                this.balances.get(userId)[baseAsset].locker += Number(quantity)
            }
    }
    }
    setBaseBalances() {
        this.balances.set("1", {
            [BASE_CURRENCY]: {
                available: 10000000,
                locked: 0
            },
            "TATA": {
                available: 10000000,
                locked: 0
            }
        });

        this.balances.set("2", {
            [BASE_CURRENCY]: {
                available: 10000000,
                locked: 0
            },
            "TATA": {
                available: 10000000,
                locked: 0
            }
        });

        this.balances.set("5", {
            [BASE_CURRENCY]: {
                available: 10000000,
                locked: 0
            },
            "TATA": {
                available: 10000000,
                locked: 0
            }
        });
    }

}

