import json
from channels.generic.websocket import AsyncWebsocketConsumer
from app.tasks import check  # Replace 'your_app_name' with the actual name of your app

class RealtimeOutput(AsyncWebsocketConsumer):
    async def connect(self):
        try:
            await self.channel_layer.group_add('output', self.channel_name)
            await self.accept()
        except Exception:
            pass

    async def disconnect(self, close_code=None):
        try:
            await self.channel_layer.group_discard('output', self.channel_name)
        except Exception:
            pass

    async def send_output(self, event):
        try:
            message=event['text']
            await self.send(message)
        except Exception:
            pass
