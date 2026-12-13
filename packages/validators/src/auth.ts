import { z}  from 'zod' 
export const signUpSchema = z.object({
    name:z.string().min(1),
    email:z.string().email(),
    password:z.string().min(8,{message:"password should atleast be 8 characters long "}).regex(/[a-z]/,{message:"password should atleast contain one lowercase letter"}).regex(/[A-Z]/,{message:"password should atleast contain one uppercase letter "}).regex(/[0-9]/,{message:"password should alteast have one number"}),
    profilePhoto:z.string().optional(),
    description:z.string().optional()
})
export const signInSchema = z.object({
    email:z.string().email(),
    password:z.string()
})

export const createOrgSchema = z.object({
    name:z.string().min(1),
    description:z.string().optional()
})
export const createBoardSchema = z.object({
    title:z.string().min(1),
    organizationId:z.uuid()
})
export const createSectionSchema = z.object({
    title:z.string().min(1),
})

export const createIssueSchema = z.object({
    title:z.string().min(1),
    description:z.string().optional(),
    sectionId:z.uuid(),
    boardId:z.uuid(),
    order:z.number().optional()
})
export const moveIssueSchema = z.object({
    sectionId:z.uuid(),
    order: z.number().int().min(0)
})

export const createCommentSchema = z.object({
    comment:z.string().trim().min(1).max(2000)
})

export type SignUpInput = z.infer<typeof signUpSchema>
export type SignInInput = z.infer<typeof signInSchema>
export type CreateOrgSchema = z.infer<typeof createOrgSchema>
export type CreateBoardSchema = z.infer<typeof createBoardSchema>
export type CreateSectionSchema = z.infer<typeof createSectionSchema>
export type CreateIssueSchema = z.infer<typeof createIssueSchema>
export type MoveIssueSchema = z.infer<typeof moveIssueSchema>
export type CreateCommentSchema = z.infer<typeof createCommentSchema>