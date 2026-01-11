from locust import HttpUser, task

class VideoUser(HttpUser):
    host = "http://localhost:8080"

    @task
    def stream_video(self):
        self.client.get(
            "/api/videos/1/stream",
            headers={
                "Range": "bytes=0-" # request from byte 0 to the end
            }
        )
