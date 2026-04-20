import { SERVER_CONFIG } from './config/server-config';
import indexHtml from '../public/index.html';
import { generateUuid } from './utils/generate-uuid';
import type { WebSocketData } from './types';
import { handleMessage } from "./handlers/message.handler";
import { handlerApiRequest } from './handlers-rest';
import { validateJwtToken } from './utils/jwt-validation';
import { userService } from './services/user.service';
import { handleGetGroupMessages } from './handlers/group-message.handlers';
import { handleAddConnectedUser, handleRemoveConnectedUser } from './handlers/connected-users.handler';

export const createServer = () => {
  const server = Bun.serve<WebSocketData>({
    port: SERVER_CONFIG.port,

    routes: {
      '/': indexHtml,
    },

    async fetch(req, server) {

      const response = await handlerApiRequest(req);
      if (response) return response;

      // Identificar nuestro cliente/usuarios
      const cookies = new Bun.CookieMap(req.headers.get('Cookie') || '');
      const jwt = cookies.get('X-Token');
      if(!jwt) {
        return new Response('Unauthorized', { status: 401 });
      }

      const { userId } = await validateJwtToken(jwt);
      if (!userId) {
        return new Response('Unauthorized', { status: 401 });
      }

      const user = await userService.getSenderById(userId);
      if (!user) {
        return new Response('Unauthorized', { status: 401 });
      }

      // Identificar nuestros clientes
      const clientId = generateUuid();
      const upgraded = server.upgrade(req, {
        data: {
          clientId,
          email: user.email,
          name: user.name,
          userId
        },
      });

      if (upgraded) return undefined;
      return new Response('Upgrade failed', { status: 500 });
    },
    websocket: {
      async open(ws) {
        // Una nueva conexión

        // Suscribir el cliente a un canal por defecto
        ws.subscribe(SERVER_CONFIG.defaultChannelName);
        ws.subscribe(ws.data.userId); // Suscribir al canal del usuario para mensajes personales

        // Cuando nos conectamos
        const groupMessage = await handleGetGroupMessages();
        ws.send(JSON.stringify(groupMessage));

        // Notificar que el usuario se conecto al chat
        const connectedUserMessage = handleAddConnectedUser({
          id: ws.data.userId,
          email: ws.data.email,
          name: ws.data.name
        });
        ws.send(JSON.stringify(connectedUserMessage));
        ws.publish(SERVER_CONFIG.defaultChannelName, JSON.stringify(connectedUserMessage));
      },
      async message(ws, message: string) {
        //* Todos los mensajes que llegan al servidor de la misma forma
        // Se envía a un Handler General
        const response = await handleMessage(message, ws.data);

        for (const message of response.personal) {
          ws.send(JSON.stringify(message));
        }

        for (const message of response.broadcast) {
          // ws.publish(SERVER_CONFIG.defaultChannelName, JSON.stringify(message));
          ws.publish(response.broadcastTo, JSON.stringify(message));
        }
      },
      close(ws, code, message) {
        // Una vez que el cliente se desconecta, "de-suscribir" del canal por defecto
        ws.unsubscribe(SERVER_CONFIG.defaultChannelName);
        ws.unsubscribe(ws.data.userId); // Desuscribir del canal del usuario

        // Notificar que un usuario salido del chat
        const connectedUserMessage = handleRemoveConnectedUser(ws.data.userId);
        ws.publish(SERVER_CONFIG.defaultChannelName, JSON.stringify(connectedUserMessage));
      },
    },
  });

  return server;
};
