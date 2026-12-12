import { prisma } from "@repo/db/client"

export async function verifyOrgAccess(userId:string, organizationId:string){
    if(!organizationId || !userId) return null

    const membership = await prisma.membership.findUnique({
        where:{
            userId_organizationId:{
                userId,organizationId
            }
        }
    })
    return membership
}