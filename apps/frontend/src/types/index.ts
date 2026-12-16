
export interface Organization {
    id:string,
    name:string,
    description?:string | null,
    inviteToken:string
}

export interface Membership{
    id:string,
    role: "admin" | "user",
    organization:Organization
}

export interface Comment{
    id:string,
    comment:string,
    createdAt:string,
    user:{id:string, name:string, profilePhoto?:string | null}
}

export interface Issue{
    id:string,
    title:string,
    description?:string,
    order:number,
    sectionId:string,
    boardId:string
}

export interface Section{
    id:string,
    title:string,
    order:number,
    boardId:string,
    issues:Issue[]
}

export interface Board{
    id:string,
    title:string,
    organizationId:string,
    sections?:Section[] 
}