import { Client } from "pg";
import { NextRequest,NextResponse } from "next/server";
import { useSearchParams } from "next/navigation";

const pgClient  = new Client({
    connectionString:'postgresql://neondb_owner:npg_ZsUuNBYAV5O6@ep-cold-shadow-a1ieb4gn-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require'
});

pgClient.connect();

export async function GET(req:NextRequest){
    const searchParams = useSearchParams();
        const market = searchParams.get('market');
        const interval = searchParams.get('interval');
        const startTime = searchParams.get('startTime');
        const endTime = searchParams.get('endTime');
        let query;
        switch (interval) {
        case '1m':
            query = `SELECT * FROM klines_1m WHERE bucket >= $1 AND bucket <= $2`;
            break;
        case '1h':
            query = `SELECT * FROM klines_1h WHERE  bucket >= $1 AND bucket <= $2`;
            break;
        case '1w':
            query = `SELECT * FROM klines_1w WHERE bucket >= $1 AND bucket <= $2`;
            break;
        default:
            return NextResponse.json({error:'Invalid interval'},{status:400})
           }
           try{
            const result = await pgClient.query(query,[new Date(Number(startTime) * 1000 ),new Date(Number(endTime) * 1000 )]);
            const array = result.rows.map(x=>({
                close:x.close,
                end:x.bucket,
                high:x.high,
                low:x.low,
                open: x.open,
                quoteVolume: x.quoteVolume,
                start: x.start,
                trades: x.trades,
                volume: x.volume,
            }))
           }catch(err){
            console.log(err);
            NextResponse.json({error:err},{status:500})
           }
         
}
