import { prisma } from "@repo/db/client";

export async function verifyBoardAccess(userId:string, boardId:string){
    const board = await prisma.board.findUnique({where:{id:boardId}, select:{organizationId:true}})
    if(!board) return null
    const membership = await prisma.membership.findUnique({where:{userId_organizationId:{userId,organizationId:board.organizationId}},include:{user:{select:{name:true}}}})
    if(!membership) return null 
    return membership
}
