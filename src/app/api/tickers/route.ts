import { NextRequest,NextResponse } from "next/server";
import { useSearchParams } from "next/navigation";
import { Client } from "pg";
import { Ticker } from "@/app/types/type";
export async function GET(){
    const pgClient = new Client({
        connectionString:process.env.DATABASE_URL,
         ssl:{
        rejectUnauthorized:false
    }
    })
    const searchParams = useSearchParams();
    const market = searchParams.get('market')
    
}
