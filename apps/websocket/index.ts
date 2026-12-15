import WebSocket, { WebSocketServer } from "ws";
import jwt, { type JwtPayload } from "jsonwebtoken"
import { verifyBoardAccess } from "./utils/verifyBoardAccess";


const JWT_SECRET = process.env.JWT_SECRET
if (!JWT_SECRET) throw new Error("JWT_SECRET is missing")
const wss = new WebSocketServer({port:Number(process.env.WS_PORT) || 3002})
console.log(`wss is running at {WS_PORT || 3002}`)
interface clientConnection{
    userId:string,
    name:string,
    socket:WebSocket
}

const BOARDS:Record <string, clientConnection[]> = {
}
//{board1:[{userid1,socket1},{user2,socket2}..]}

const SYNC_EVENTS = new Set(["issue_created", "issue_moved", "issue_deleted", "section_created", "section_deleted", "comment_added"])

wss.on("connection", (socket)=>{
    let currentBoardId:string | null = null
    let currentUserId :string | null = null
    let currentUsername:string| null = null 

    function leaveCurrentBoard(){
        if(!currentBoardId || !currentUserId || !BOARDS[currentBoardId]) return

        BOARDS[currentBoardId] = BOARDS[currentBoardId].filter((client)=>client.socket !=socket)
        if(BOARDS[currentBoardId].length === 0) delete BOARDS[currentBoardId]
        else if(!BOARDS[currentBoardId]?.some((client)=>client.userId === currentUserId)){
            const payload = JSON.stringify({
                type:'user_left',
                userId:currentUserId,
                name:currentUsername

            })
            BOARDS[currentBoardId].forEach((client)=>{
                if(client.socket.readyState === WebSocket.OPEN){
                    client.socket.send(payload)
                }
            })
        }
        currentBoardId = null 
        currentUserId  = null 
        currentUsername= null 
    }

    socket.on("message", async (data)=>{
        let parsedData;
        try {
            parsedData = JSON.parse(data.toString())
        } catch (error) {
            return
        }
        if(!parsedData || typeof parsedData !== "object") return 
        if(parsedData.type === "join"){
                    
        const {boardId, token} = parsedData
        if (typeof boardId !== "string" || typeof token !== "string") {
              socket.send(JSON.stringify({ type: "error", message: "Invalid join payload" }));
              return;}  
        let userId
        try {   
            const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload
            if (!decoded.userId || typeof decoded.userId !== "string") {
                throw new Error("Missing userId");
            }
            userId = decoded.userId
        } catch (error) {
            socket.send(JSON.stringify({ type: "error", message: "Unauthorized" }));
            socket.close();
            return;
        }
        const membership = await verifyBoardAccess(userId,boardId)
        if(!membership){
            socket.send(JSON.stringify({type:'error', message:"FORBIDDEN"}))
            socket.close()
            return }

        if(currentBoardId)leaveCurrentBoard()

        currentBoardId = boardId
        currentUserId = userId
        currentUsername = membership.user.name

        if(!BOARDS[boardId]) BOARDS[boardId]=[]

        const alreadyInRoom = BOARDS[boardId].some((client)=>client.userId==userId)
        
        if(!alreadyInRoom){
            const joinPayload = JSON.stringify({
                type:"user_joined",
                user:{userId, name:currentUsername}
            })
              BOARDS[boardId].forEach((client)=>{
                if(client.socket.readyState === WebSocket.OPEN){
                    client.socket.send(joinPayload)
                }
            })
        }
       
        const uniqueUsers = Array.from(new Map(BOARDS[boardId].filter((u)=>u.userId!==userId).map(u=>[u.userId,{userId:u.userId,name:u.name}])).values())

        BOARDS[boardId].push({userId,name:currentUsername,socket})
        socket.send(
            JSON.stringify({
                type:'initial_state',
                users:uniqueUsers
                })
            )
        }else if(SYNC_EVENTS.has(parsedData.type)){
            if(!currentBoardId || !currentUserId || !currentUsername) return 

            const syncPayload = JSON.stringify({
                ...parsedData,
                userId:currentUserId,
                userName:currentUsername
            })
            BOARDS[currentBoardId]?.forEach((client)=>{
                if(client.socket !== socket && client.socket.readyState==WebSocket.OPEN){
                    client.socket.send(syncPayload)
                }
            })
        }
        
    })

    socket.on("close", ()=>{
        leaveCurrentBoard()
    })
    socket.on("error", console.error)


})

