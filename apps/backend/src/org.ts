import { prisma } from "@repo/db/client"
import { createOrgSchema } from "@repo/validators/auth"
import express, { type NextFunction, type Request, type Response }  from "express"
export const orgRouter = express.Router()

orgRouter.post("/", async (req:Request, res:Response, next:NextFunction)=>{
    const userId = req.userId
    if(!userId) return res.status(401).json({success: false,error: "UNAUTHORIZED",});
    const {success, data} = createOrgSchema.safeParse(req.body)
    if(!success){
        return res.status(400).json({
        success: false,
        error: "INVALID_REQUEST",
      });
    }
   try {
     const org = await prisma.organization.create({
        data:{
            name:data.name,
            description:data.description,
            membership:{
                create:{
                    userId,
                    role:'admin'
                }
            }
        },
        include:{
            membership:true
        }
    })
    return res.status(201).json({success:true,org})
   } catch (error) {
        next(error)
   }
    
})

orgRouter.get("/", async (req:Request,res:Response)=>{
        const userId = req.userId
        if(!userId) return res.status(401).json({success: false,error: "UNAUTHORIZED",});
        try {
            const memberships = await prisma.membership.findMany({
            where:{userId},
            include:{
                organization:true
            }
        })
        return res.status(200).json({success:true,memberships})
        } catch (error) {
            return res.status(500).json({success:false, message:"internal error"})
        }
})

orgRouter.post("/join/:inviteToken", async (req:Request, res:Response)=>{
    const userId = req.userId
    const inviteToken = req.params.inviteToken
     if (!userId) {return res.status(401).json({ success: false, message: "UNAUTHORIZED" });}
     if (!inviteToken || typeof inviteToken != "string") {return res.status(400).json({ success: false, message: "Invitetoken is required" });}

      const org = await prisma.organization.findUnique({where:{inviteToken}})
      if(!org) return res.status(400).json({success:false, message:"invalid invitetoken"})
     await prisma.membership.create({
        data:{
            userId,organizationId:org.id, 
        }
     })
     return res.status(201).json({success:true,org})
    })
orgRouter.patch("/:orgId/invite", async (req:Request, res:Response)=>{
    const userId = req.userId
    const orgId = req.params.orgId
    if (!userId) {return res.status(401).json({ success: false, message: "UNAUTHORIZED" });}
    if (!orgId || typeof orgId != "string") {return res.status(400).json({ success: false, message: "Organization ID is required" });}
    const membership = await prisma.membership.findUnique({where:{userId_organizationId:{userId,organizationId:orgId}}})
    if(!membership || membership.role !="admin") return res.status(403).json({success:false, message:"forbidden"})
    
    const updatedOrg = await prisma.organization.update({where:{id:orgId}, data:{inviteToken:crypto.randomUUID()}})
    return res.status(200).json({success:true,inviteToken: updatedOrg.inviteToken})

})