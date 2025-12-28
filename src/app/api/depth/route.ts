import { RedisManager } from "@/lib/RedisManager";
import { NextRequest,NextResponse } from "next/server";
import { GET_DEPTH } from "@/Engine/Types/index"

export async function GET(req:NextRequest){
    const {searchParams} = new URL(req.url);
    const symbol = searchParams.get('symbol');
    
  if (!symbol) {
    return NextResponse.json({ error: "Missing symbol" }, { status: 400 });
  }
    const response = await RedisManager.getInstance().sendAndAwait({
        type:GET_DEPTH,
        data:{
            market:symbol as string
        }
    })

    return NextResponse.json(response.payload);
    
}