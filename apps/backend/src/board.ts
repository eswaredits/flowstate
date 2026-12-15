import { prisma } from '@repo/db/client'
import { createBoardSchema, createCommentSchema, createIssueSchema, createSectionSchema, moveIssueSchema } from '@repo/validators/auth'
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
                        orderBy:{order:'asc'},
                        include:{
                            _count: { select: { comments: true } }
                        }
                    }
                }
            }}
    })
    if(!board) return res.status(404).json({success:false, message:"board not found"})
    return res.status(200).json({success:true, board, role:membership.role})
})

//add column/section for a board
boardRouter.post("/:boardId/sections", async (req:Request, res:Response)=>{
    const userId = req.userId
    const boardId = req.params.boardId
    if(!userId) return res.status(401).json({success:false, message:"unauthorized"})
    if (!boardId || typeof boardId !== "string") {return res.status(400).json({ success: false, message: " boardId is required" });}
    const {success,data} = createSectionSchema.safeParse(req.body)
    if(!success) return res.status(400).json({success:false,message:'invalid data'})
    if(!data.title || typeof data.title !== "string") return res.status(400).json({success:false, message:"please enter title"})
    const membership = await verifyBoardAccess(userId,boardId)
    if(!membership || membership.role !== 'admin') return res.status(403).json({success:false,message:"only admins can create sections"})
    const count = await prisma.section.count({where:{boardId}})
    const section = await prisma.section.create({
        data:{
            title:data.title,
            boardId,
            order:count
        }
    })
    return res.status(201).json({success:true, section})
})

boardRouter.delete("/sections/:sectionId", async(req:Request, res:Response)=>{
    const userId = req.userId
    const sectionId = req.params.sectionId
    if(!userId) return res.status(401).json({success:false, message:"unauthorized"})
    if (!sectionId || typeof sectionId !== "string") {return res.status(400).json({ success: false, message: " sectionId is required" });}
    const section = await prisma.section.findUnique({where:{id:sectionId},
        include:{
            board:{select:{organizationId:true}}
        }
    })
    if(!section) return res.status(404).json({success:false, message:"section not found"})
    const membership = await verifyOrgAccess(userId,section.board.organizationId)
    if(!membership || membership.role !== 'admin') return res.status(403).json({success:false,message:"only admins can delete sections"})

    await prisma.$transaction([
        prisma.comment.deleteMany({where:{issue:{
            sectionId
        }}}),
        prisma.issue.deleteMany({where:{sectionId}}),
        prisma.section.delete({where:{id:sectionId}}),
       
    ])
    return res.status(200).json({success:true, message:"section deleted"})
})

//create issue/card
boardRouter.post("/:boardId/issue", async(req:Request,res:Response)=>{
    const userId = req.userId
    const boardId = req.params.boardId
    if(!userId) return res.status(401).json({success:false, message:"unauthorized"})
    if (!boardId || typeof boardId !== "string") {return res.status(400).json({ success: false, message: " boardId is required" });}
    const {success,data} = createIssueSchema.safeParse(req.body)
    if(!success) return res.status(400).json({success:false,message:'invalid data'})
    if(!data.title || typeof data.title !== "string") return res.status(400).json({success:false, message:"please enter title"})
    const membership = await verifyBoardAccess(userId,boardId)
    if(!membership) return res.status(403).json({success:false,message:"forbidden"})
    
    const section = await prisma.section.findUnique({where:{id:data.sectionId},select:{boardId:true}})
    if(!section || section.boardId !== boardId) return res.status(400).json({success:false, message:"invalid board or section"})
    //const count = await prisma.issue.count({where:{sectionId:data.sectionId}})

    const lastIssue = await prisma.issue.findFirst({
        where:{
            sectionId:data.sectionId},
            orderBy:{order:'desc'},
            select:{order:true}
            })
    const nextOrder = lastIssue ? lastIssue.order+1:0

    const issue = await prisma.issue.create({data:{title:data.title, description:data.description, sectionId:data.sectionId, boardId:boardId, order:nextOrder}})
    return res.status(201).json({success:true, issue, message:"issue created successfully"})
})

// Drag-and-Drop Move
boardRouter.patch("/issue/:issueId/move", async (req:Request, res:Response)=>{
    const userId = req.userId
    const issueId = req.params.issueId
    if(!userId) return res.status(401).json({success:false, message:"unauthorized"})
    if (!issueId || typeof issueId !== "string") {return res.status(400).json({ success: false, message: " issueID is required" });}
    const {success,data}  = moveIssueSchema.safeParse(req.body)
    if(!success) return res.status(400).json({success:false,message:'invalid data'})
    const { sectionId: newSectionId, order: requestedOrder } = data
    const issue = await prisma.issue.findUnique({where:{id:issueId}, select:{id:true, boardId:true, sectionId:true, order:true}})
    if(!issue) return res.status(404).json({success:false, message:"not found"})

    const membership = await verifyBoardAccess(userId,issue.boardId)
    if(!membership) return res.status(403).json({success:false,message:"forbidden"})

    const targetSection = await prisma.section.findUnique({where:{id:newSectionId}, select:{boardId:true}})
    if(!targetSection || targetSection.boardId !== issue.boardId) return res.status(400).json({success:false, message:"invalid board"})
    
    // 1. Geting all OTHER cards in the target column, in order
    const otherIssues = await prisma.issue.findMany({
        where:{sectionId:newSectionId, id:{not:issueId}},
        orderBy:{order:'asc'},
        select:{id:true}
    })
    // 2. Droping our card into the exact spot 
    const orderedIds = otherIssues.map((i)=>i.id)
    orderedIds.splice(requestedOrder,0,issueId)

    // 3. Save to db
    await prisma.$transaction(
        orderedIds.map((id,index)=>{
        return prisma.issue.update({
            where:{ id },
            data:{ order:index, sectionId:newSectionId }
        })
    }))

    return res.status(200).json({success:true, message:"issue moved"})
})

//delete issue/card
boardRouter.delete("/issue/:issueId", async (req:Request, res:Response)=>{
    const userId = req.userId
    const issueId = req.params.issueId
    if(!userId) return res.status(401).json({success:false, message:"unauthorized"})
    if (!issueId || typeof issueId !== "string") {return res.status(400).json({ success: false, message: " issueID is required" });}
    const issue = await prisma.issue.findUnique({where:{id:issueId}, select:{boardId:true}})
    if(!issue) return res.status(404).json({success:false, message:"not found"})
    const membership = await verifyBoardAccess(userId,issue.boardId)
    if(!membership) return res.status(403).json({success:false,message:"forbidden"})
    await prisma.$transaction([
        prisma.comment.deleteMany({where:{issueId}}),
        prisma.issue.delete({where:{id:issueId}})
    ])
    return res.status(200).json({success:true, message:"issue deleted"})
})

// create comment

boardRouter.post("/issue/:issueId/comment", async (req:Request , res:Response)=>{
    const userId = req.userId
    const issueId = req.params.issueId
    if(!userId) return res.status(401).json({success:false, message:"unauthorized"})
    if (!issueId || typeof issueId !== "string") {return res.status(400).json({ success: false, message: " issueID is required" });}
    const {success,data}  = createCommentSchema.safeParse(req.body)
    if(!success) return res.status(400).json({success:false,message:'invalid data'})
    const issue = await prisma.issue.findUnique({where:{id:issueId}, select:{boardId:true}})
    if(!issue) return res.status(404).json({success:false, message:"not found"})
    const membership = await verifyBoardAccess(userId,issue.boardId)
    if(!membership) return res.status(403).json({success:false,message:"forbidden"})
    const comment = await prisma.comment.create({
        data:{
            comment:data.comment,
            issueId,
            userId
        },
        include:{
            user:{
                select:{
                    id:true,
                    name:true,
                    profilePhoto:true
                }
            }
        }
    })
    return res.status(201).json({success:true, message:"comment added", comment})
})

boardRouter.get("/issue/:issueId/comments", async (req:Request, res:Response)=>{
    const userId = req.userId
    const issueId = req.params.issueId
    if(!userId) return res.status(401).json({success:false, message:"unauthorized"})
    if (!issueId || typeof issueId !== "string") {return res.status(400).json({ success: false, message: " issueID is required" });}
    const issue = await prisma.issue.findUnique({where:{id:issueId}, select:{boardId:true}})
    if(!issue) return res.status(404).json({success:false, message:"not found"})
    const membership = await verifyBoardAccess(userId,issue.boardId)
    if(!membership) return res.status(403).json({success:false,message:"forbidden"})
    const comments = await prisma.comment.findMany({
        where:{issueId},
        orderBy:{createdAt:'asc'},
        include:{
            user:{
                select:{
                    id:true,name:true,profilePhoto:true
        }}}
    })
    return res.status(200).json({success:true, comments})
})