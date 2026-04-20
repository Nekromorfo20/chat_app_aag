import { SERVER_CONFIG } from "../config/server-config";
import { messageSchema } from "../schemas/websocket-message.schema";
import type { WebSocketData, HandleResult } from "../types";
import { handlerDirectMessage } from "./direct-messages.handlers";
import { createErrorResponse } from "./error.handlers";
import { handleSendGroupMessages } from "./group-message.handlers";

//! General Handler o controlador general
export const handleMessage = async (message: string, webSocketData: WebSocketData): Promise<HandleResult> => {
  try {
    const jsonData = JSON.parse(message);
    const parsedResult = messageSchema.safeParse(jsonData);

    if (!parsedResult.success) {
      console.log(parsedResult.error);
      const errorMessage = parsedResult.error.issues
        .map((issue) => issue.message)
        .join(', ');

      return createErrorResponse(`Validation error ${errorMessage}`);
    }

    const { type, payload } = parsedResult.data;

    switch (type) {
      case 'SEND_GROUP_MESSAGES':
        const groupMessage = await handleSendGroupMessages({
          content: payload.content,
          senderId: webSocketData.userId,
          groupId: payload.groupId
        });
        return {
          broadcast: [groupMessage],
          personal: [groupMessage],
          broadcastTo: payload.groupId || SERVER_CONFIG.defaultChannelName
        }

      // case 'GET_DIRECT_MESSAGES':
      //   // TODO
      //   break;

      case 'SEND_DIRECT_MESSAGES':
        const directMessage = await handlerDirectMessage({
          content: payload.content,
          receiverId: payload.receiverId,
          senderId: webSocketData.userId,
        });

        return {
          personal: [directMessage],
          broadcast: [directMessage],
          broadcastTo: payload.receiverId,
        };

      default:
        return createErrorResponse(`Type message not implemented: ${type}`);
    }
  } catch (error) {
    return createErrorResponse(`Validation error - Message is not a JSON Objet`);
  }
};
