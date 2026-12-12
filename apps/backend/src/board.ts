import { prisma } from '@repo/db/client'
import { createBoardSchema } from '@repo/validators/auth'
import express, { type Request, type Response } from 'express'
import { verifyOrgAccess } from './utils/verifyOrgAccess'
import { verifyBoardAccess } from './utils/verifyBoardAccess'
export const boardRouter = express.Router()

boardRouter.post("/", async(req:Request, res:Response)=>{
    const userId = req.userId
    if(!userId) return res.status(401).json({success:false, message:"unauthorized"})
    const {success,data} = createBoardSchema.safeParse(req.body)
    if(!success) return res.status(400).json({success:false,message:'invalid data'})
    const membership = await verifyOrgAccess(userId, data.organizationId)
    if(!membership) return res.status(403).json({success:false,message:"forbidden"})
    const board = await prisma.board.create({
    data:{
        title:data.title,
        organizationId:data.organizationId,
        sections:{
            create:[
            { title: "To Do", order: 0 },
            { title: "In Progress", order: 1 },
            { title: "Done", order: 2 }]
        }
    },
    include:{
        sections:true
    }})
    return res.status(201).json({ success: true, board })
})


//List Workspace/org Boards
boardRouter.get("/org/:orgId", async (req:Request, res:Response)=>{
    const userId = req.userId
    if(!userId) return res.status(401).json({success:false, message:"unauthorized"})
    const orgId  = req.params.orgId
    if (!orgId || typeof orgId != "string") {return res.status(400).json({ success: false, message: "Organization ID is required" });}
    const membership = await verifyOrgAccess(userId,orgId)
    if(!membership) return res.status(403).json({success:false,message:"forbidden"})
    
    const boards = await prisma.board.findMany({
        where:{organizationId:orgId}})

    return res.status(200).json({success:true,boards})
})

//full Kanban board state
boardRouter.get("/:boardId", async(req:Request, res:Response)=>{
    const userId = req.userId
    const boardId = req.params.boardId
    if(!userId) return res.status(401).json({success:false, message:"unauthorized"})
    if (!boardId || typeof boardId != "string") {return res.status(400).json({ success: false, message: " boardId is required" });}
    const membership = await verifyBoardAccess(userId,boardId)
    if(!membership) return res.status(403).json({success:false,message:"forbidden"})
    
    const board = await prisma.board.findUnique({
        where:{id:boardId},
        include:{
            sections:{
                orderBy:{order:'asc'},
                include:{
                    issues:{
                        orderBy:{order:'asc'}
                    }
                }
            }}
    })
    if(!board) return res.status(404).json({success:false, message:"board not found"})
    return res.status(200).json({success:true, board, role:membership.role})
})