import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET!;

declare global { namespace Express { interface Request { userId?: string } } }


export const authMiddleware= async (req:Request,res:Response,next:NextFunction)=>{
    const authHeader = req.headers.authorization;
    if(!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({message:"no token provided"})
    
    const token = authHeader.split(" ")[1]
    if (!token) {
    return res.status(401).json({ message: "Malformed token" });
  }
  try {

    const decoded = jwt.verify(token,JWT_SECRET) as JwtPayload
    if(!decoded.userId){
             return res.status(403).json({ message: "Invalid token" });
        }
    else{
       req.userId = decoded.userId
       next()
    }
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}