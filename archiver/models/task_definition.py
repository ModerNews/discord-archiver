from pydantic import BaseModel


class TaskDefinition(BaseModel):
    channels: list[str]
