import { z } from 'zod'

export const addUserSchema = z.object({
    role: z.string(),
    nom: z.string(),
    prenom: z.string(),
})

export type addUserInput = z.infer<typeof addUserSchema>

export const addUser = ({ data }: { data: addUserInput}) => {
    return fetch('/api/users/add-user', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    })
}
