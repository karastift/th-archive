import random
import string

from locust import HttpUser, task

API_HOSTNAME = "http://10.100.8.145"

VIDEO_ID = 5


class VideoUser(HttpUser):
    host = API_HOSTNAME

    @task
    def stream_video(self):
        self.client.get(
            f"/api/videos/{VIDEO_ID}/stream",
            headers={"Range": "bytes=0-"},  # request from byte 0 to the end
        )


class RegistrationUser(HttpUser):
    host = API_HOSTNAME

    @task
    def register_user(self):
        # Generate a unique username each request to avoid duplicates
        username = "Tim_" + "".join(
            random.choices(string.ascii_letters + string.digits, k=5)
        )
        payload = {"username": username, "role": "student", "description": "Geiler Typ"}
        self.client.post("/api/users/register", json=payload)


class ReactionUser(HttpUser):
    host = API_HOSTNAME

    def on_start(self):
        # Use Peter Bernhardt
        self.user_id = 1000
        self.last_reaction_id = None

    @task
    def like_or_unlike(self):
        video_id = VIDEO_ID

        if self.last_reaction_id is None:
            # Send a "like"
            payload = {"user_id": self.user_id, "video_id": video_id, "reaction": True}
            response = self.client.post("/api/reactions/", json=payload)
            if response.status_code == 201 or response.status_code == 200:
                # Store the reaction ID for later "unlike"
                self.last_reaction_id = response.json().get("id")
        else:
            # Send an "unlike" (DELETE)
            self.client.delete(f"/api/reactions/{self.last_reaction_id}")
            self.last_reaction_id = None
