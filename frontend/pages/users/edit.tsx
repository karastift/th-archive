import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { Navbar } from "../../components/Navbar";
import { useUserSession } from "../../lib/session";
import { editUser } from "../../lib/api";

export default function NewUserPage() {
  const router = useRouter();

  const { user, setUser } = useUserSession();

  const [username, setUsername] = useState("");
  const [role, setRole] = useState<"student" | "professor">("student");
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setRole(user.role);
      setDescription(user.description ?? "");
    }
  }, [user]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Nutzer nicht geladen");
      return;
    }
    if (!username.trim()) {
      toast.error("Username is required");
      return;
    }
    try {
      setSubmitting(true);
      const created = await editUser({
        id: user.id,
        username: username.trim(),
        role,
        description,
      });
      setUser(created);
      toast.success("Nutzer bearbeitet");
      router.push("/");
    } catch (err) {
      console.error(err);
      toast.error("Bearbeiten fehlgeschlagen");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      {!user ? (
        <div className="max-w-md mx-auto px-6 py-10">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            Nutzer bearbeiten
          </h1>
          <div className="flex items-center justify-center py-16">
            <span className="h-6 w-6 mr-3 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
            <span className="text-gray-700">Lade Nutzerdaten…</span>
          </div>
        </div>
      ) : (
        <div className="max-w-md mx-auto px-6 py-10">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            Nutzer bearbeiten
          </h1>
          <form
            onSubmit={onSubmit}
            className="bg-white rounded-lg shadow p-6 space-y-4"
          >
            <div>
              <label className="block text-gray-700 mb-2">Nutzername</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-gray-100 text-gray-900 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Nutzername eingeben"
              />
            </div>
            <div>
              <label className="block text-gray-700 mb-2">Rolle</label>
              <select
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as "student" | "professor")
                }
                className="w-full bg-gray-100 text-gray-900 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="student">student</option>
                <option value="professor">professor</option>
              </select>
            </div>
            <div>
              <label className="block text-gray-700 mb-2">Beschreibung</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-gray-100 text-gray-900 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Beschreibung eingeben"
              />
            </div>
            <div className="flex items-center justify-end space-x-3">
              <button
                type="button"
                className="px-4 py-2 rounded-lg bg-gray-200 text-gray-900 hover:bg-gray-300 transition"
                onClick={() => router.back()}
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {submitting ? "Wird bearbeitet..." : "Bearbeiten"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
