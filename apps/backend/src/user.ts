import { signInSchema, signUpSchema } from "@repo/validators/auth"
import express, {type Request, type Response} from "express"
import {prisma} from "@repo/db/client"
import jwt from "jsonwebtoken";
export const userRouter = express.Router()

userRouter.post("/api/v1/signup",async (req:Request,res:Response)=>{
    const isValid = signUpSchema.safeParse(req.body)
        if(!isValid.success){
        const errors = isValid.error.issues.map(err=>err.message)
         return res.status(400).json({success:false,message:errors})
        }
    const {name,email,password,description,profilePhoto} = isValid.data
    try {
        const existingUser = await prisma.user.findUnique({where:{email}})
        if(existingUser) return res.status(409).json({success:false,message:"user already exist"})

        const hashedPassword = await Bun.password.hash(password)
        const newUser = await prisma.user.create({data:{name,email,password:hashedPassword,description,profilePhoto}, select:{id:true,name:true, email:true}}) 
        const token = jwt.sign({userId:newUser.id,email:newUser.email},process.env.JWT_SECRET!,{expiresIn:'7d'})
        res.status(201).json({success:true, message:"signup successfull",newUser,token})
    } catch (error) {
        console.log(error)
        return res.status(500).json({success:false, message:"internal server error"})
    }
})

userRouter.post("/api/v1/signin",async (req:Request,res:Response)=>{
    const isValid = signInSchema.safeParse(req.body)
    if(!isValid.success){
        const errors = isValid.error.issues.map(err=>err.message)
         return res.status(400).json({success:false,message:errors})
        }
    const {email,password} = isValid.data

     try {
        const userExist = await prisma.user.findUnique({where:{email}, select:{id:true,name:true,email:true}})
        if(!userExist) return res.status(401).json({success:false,message:"Invalid email or password"})
        const isPassword = await Bun.password.verify(password, userExist.password)
        if(!isPassword) return res.status(401).json({success:false,message:"Invalid email or password"})
        const token = jwt.sign({userId:userExist.id, email:userExist.email},process.env.JWT_SECRET!,{expiresIn:'7d'})
        return res.status(200).json({success:true,message:"signin successful",token})
    } catch (error) {
        return res.status(500).json({success:false, message:"internal server error"})
    }
})

