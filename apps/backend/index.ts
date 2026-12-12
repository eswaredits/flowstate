import express, { type Response, type Request , type ErrorRequestHandler , type NextFunction} from "express"
import cors from 'cors'
import { userRouter } from "./src/user"
import { orgRouter } from "./src/org"
import { authMiddleware } from "./src/authMiddleware"
const app = express()
const port = 3000


app.use(express.json())
app.use(cors())
app.use(userRouter)
app.use("/api/v1/orgs", authMiddleware ,orgRouter)





const errorHandler:ErrorRequestHandler = (err, req, res, next)=>{
    console.log(err)
    if (err?.code === "P2002") {
    return res.status(409).json({ success: false, error: "ALREADY_EXISTS" });
  }
    return res.status(500).json({message:"internal server error"})
}

app.use(errorHandler)
app.listen(port, ()=>{
    console.log(`backend is running at ${port}`)
})