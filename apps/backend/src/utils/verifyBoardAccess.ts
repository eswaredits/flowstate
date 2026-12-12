import { prisma } from "@repo/db/client";
import { verifyOrgAccess } from "./verifyOrgAccess";

export async function verifyBoardAccess(userId:string,boardId:string){
        if(!boardId) return null
        const board = await prisma.board.findUnique({
            where:{
                id:boardId
            },
            select:{
                organizationId:true
            }
        })
        if(!board) return null
        const membership =await verifyOrgAccess(userId,board.organizationId)
        return membership
}