import { BASE_CURRENCY } from "./Engine";
export interface Order {
    price: number;
    quantity: number;
    filled: number;
    orderId: string;
    side: 'buy' | 'sell';
    userId: string;
}

export interface Fill {
    price: number;
    qty: number;
    tradeId: number;
    makerId: string;
    makerOrderId: string;
}

export class OrderBook {
    bids: Order[];
    asks: Order[];
    baseAsset: string;
    quoteAsset: string = BASE_CURRENCY;
    lastTradeId: number;
    currentPrice: number;

    constructor(bids: Order[], asks: Order[], baseAsset: string, lastTradeId: number, currentPrice: number) {
        this.bids = bids;
        this.asks = asks;
        this.baseAsset = baseAsset;
        this.lastTradeId = lastTradeId;
        this.currentPrice = currentPrice;
    }

    ticker() {
        return `${this.baseAsset}_${this.quoteAsset}`;
    }

    getSnapshot() {
        return {
            baseAsset: this.baseAsset,
            bids: this.bids,
            asks: this.asks,
            lastTradeId: this.lastTradeId,
            currentPrice: this.currentPrice
        };
    }

    addOrder(order: Order): { executedQty: number, fills: Fill[] } {
        if (order.side === 'buy') {
            const { executedQty, fills } = this.matchBid(order);
            order.filled = executedQty;
            if (executedQty === order.quantity) {
                return { executedQty, fills };
            }
            this.bids.push(order);
            return { executedQty, fills };
        } else {
            const { executedQty, fills } = this.matchAsk(order);
            order.filled = executedQty;
            if (executedQty === order.quantity) {
                return { executedQty, fills };
            }
            this.asks.push(order);
            return { executedQty, fills };
        }
    }

    matchBid(order: Order): { executedQty: number, fills: Fill[] } {
        const fills: Fill[] = [];
        let executedQty = 0;

        for (let i = 0; i < this.asks.length; i++) {
            if (this.asks[i].price <= order.price && executedQty < order.quantity) {
                const filledQty = Math.min(order.quantity - executedQty, this.asks[i].quantity - this.asks[i].filled);
                executedQty += filledQty;
                this.asks[i].filled += filledQty;
                fills.push({
                    price: this.asks[i].price,
                    qty: filledQty,
                    makerId: this.asks[i].userId,
                    makerOrderId: this.asks[i].orderId,
                    tradeId: this.lastTradeId++
                });
            }
        }

        for (let i = 0; i < this.asks.length; i++) {
            if (this.asks[i].filled === this.asks[i].quantity) {
                this.asks.splice(i, 1);
                i--;
            }
        }

        return { executedQty, fills };
    }

    matchAsk(order: Order): { fills: Fill[], executedQty: number } {
        const fills: Fill[] = [];
        let executedQty = 0;

        for (let i = 0; i < this.bids.length; i++) {
            if (this.bids[i].price >= order.price && executedQty < order.quantity) {
                const filledQty = Math.min(order.quantity - executedQty, this.bids[i].quantity - this.bids[i].filled);
                executedQty += filledQty;
                this.bids[i].filled += filledQty;
                fills.push({
                    price: this.bids[i].price,
                    qty: filledQty,
                    makerId: this.bids[i].userId,
                    makerOrderId: this.bids[i].orderId,
                    tradeId: this.lastTradeId++
                });
            }
        }

        for (let i = 0; i < this.bids.length; i++) {
            if (this.bids[i].filled === this.bids[i].quantity) {
                this.bids.splice(i, 1);
                i--;
            }
        }

        return { fills, executedQty };
    }

    getDepth(){
        const bids:[string,string][]= []
        const asks:[string,string][]= []

        const bidObj:{[key:string]:number} = {}
        const askObj:{[key:string]:number} = {}

        for(let i = 0 ; i<this.bids.length; i++){
            const order = this.bids[i];
            if(!bidObj[order.price]){
                bidObj[order.price]=0
            }
                bidObj[order.price] +=order.quantity; 
        }
        for(let i = 0 ; i<this.asks.length; i++){
            const order = this.asks[i];
            if(!askObj[order.price]){
                askObj[order.price]=0
            }
                askObj[order.price] +=order.quantity; 
        }

        for(let price in bidObj){
            bids.push([price,bidObj[price].toString()]);
        }
        for(let price in askObj){
            asks.push([price,askObj[price].toString()]);
        }
        return{
            bids,
            asks
        }
    }

    getOpenOrders(userId:string):Order[]{
        const asks = this.asks.filter(o=>o.userId ==userId);
        const bids = this.bids.filter(o=>o.userId ==userId);
        return [...asks,...bids]
    }
    
}
