import { prisma } from "../prisma/db";
import { ConnectedUsersStore } from "../store/connected-users.store";
import type { Sender } from "../types/chat-message.types";

class UserServie {
    private connectedUsersStore = new ConnectedUsersStore();

    async getSenderById (userId : string) : Promise<Sender | null> {
        const user = await prisma.user.findUnique({
            where: {
                id: userId
            }
        });

        if(!user) return null;

        return {
            id: user.id,
            email: user.email,
            name: user.name
        }
    }

    getConnectedUsers() : Sender[] {
        return this.connectedUsersStore.getUsers();
    }

    addUser(user : Sender) {
        this.connectedUsersStore.addUser(user);
    }

    removeUser(userId : string) {
        this.connectedUsersStore.removeUser(userId);
    }
}

export const userService = new UserServie();