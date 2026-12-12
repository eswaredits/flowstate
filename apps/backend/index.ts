import express, { type Response, type Request , type ErrorRequestHandler , type NextFunction} from "express"
import cors from 'cors'
import { userRouter } from "./src/user"
const app = express()
const port = 3000


app.use(express.json())
app.use(cors())
app.use(userRouter)





const errorHandler:ErrorRequestHandler = (err, req, res, next)=>{
    console.log(err)
    return res.status(500).json({message:"internal server error"})
}

app.use(errorHandler)
app.listen(port, ()=>{
    console.log(`backend is running at ${port}`)
})