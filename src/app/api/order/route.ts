import  { NextResponse,NextRequest } from "next/server";
import { RedisManager } from "@/lib/RedisManager";
import { CREATE_ORDER, CANCEL_ORDER, ON_RAMP, GET_OPEN_ORDERS } from "@/Engine/Types/index";

export async function POST(req:NextRequest){
    const {market,price,quantity,side,userId} = await req.json();
    console.log({market,price,quantity,side,userId})
    const redisInstance = RedisManager.getInstance();
    const response = await redisInstance.sendAndAwait({
        type:CREATE_ORDER,
        data:{
            market,
            price,
            quantity,
            side,
            userId
        }
    })
    return NextResponse.json(response.payload)

}

export async function Delete(req:NextRequest){
    const {orderId,market} = await req.json();
    const response = await RedisManager.getInstance().sendAndAwait({
        type:CANCEL_ORDER,
        data:{
            orderId,
            market
        }
    });
   return NextResponse.json(response.payload)

}

export async function GET(req:NextRequest){
    const {searchParams} = new URL(req.url)
    const userId = searchParams.get("userId");
    const market = searchParams.get("market")

    const response = await RedisManager.getInstance().sendAndAwait({
        type:GET_OPEN_ORDERS,
        data:{
            userId:userId as string,
            market:market as string
        }
    })

    return NextResponse.json(response.payload);
}