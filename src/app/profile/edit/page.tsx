// src/app/profile/edit/page.tsx
"use client";

import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { ArrowLeft, Globe, Lock, Save, Shield } from "lucide-react";

const OCCUPATIONS = ["Student", "Professional", "Educator", "Other"];

const EXPERTISE_LEVELS = [
  "Novice",
  "Advanced Beginner",
  "Competent",
  "Proficient",
  "Expert",
];

const ASPIRATIONS = [
  "Air Force Intelligence",
  "Army Intelligence",
  "Central Intelligence Agency",
  "Coast Guard Intelligence",
  "Defense Intelligence Agency",
  "Department of Energy",
  "Department of Homeland Security",
  "Department of State",
  "Department of the Treasury",
  "Drug Enforcement Administration",
  "Federal Bureau of Investigation",
  "Marine Corps Intelligence",
  "National Geospatial-Intelligence Agency",
  "National Reconnaissance Office",
  "National Security Agency",
  "Navy Intelligence",
  "Space Force Intelligence",
];

const GENDERS = [
  "Male",
  "Female",
  "Non-binary",
  "Other",
  "Prefer not to say",
];

const ETHNICITIES = ["Hispanic or Latino", "Not Hispanic or Latino"];

const RACES = [
  "American Indian or Alaska Native",
  "Asian",
  "Black or African American",
  "Hispanic or Latino",
  "Native Hawaiian or Other Pacific Islander",
  "White",
  "Two or More Races",
  "Some Other Ethnicity",
];

export default function EditProfilePage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState({
    occupation: "",
    major: "",
    school: "",
    expertise: "",
    aspiration: "",
    isPrivate: false,
    age: "",
    birthday: "",
    gender: "",
    ethnicity: "",
    race: "",
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch(`/api/profile/check?userId=${user?.id}`);
        const data = await res.json();
        if (data.exists && data.profile) {
          setForm({
            occupation: data.profile.occupation ?? "",
            major: data.profile.major ?? "",
            school: data.profile.school ?? "",
            expertise: data.profile.expertise ?? "",
            aspiration: data.profile.aspiration ?? "",
            isPrivate: Boolean(data.profile.isPrivate),
            age: data.profile.age ?? "",
            birthday: data.profile.birthday ?? "",
            gender: data.profile.gender ?? "",
            ethnicity: data.profile.ethnicity ?? "",
            race: data.profile.race ?? "",
          });
        }
      } catch (error) {
        console.error("Failed to load profile:", error);
      }
    };

    if (user?.id) fetchProfile();
  }, [user?.id]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch("/api/profile/edit", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const err = await res.json();
        console.error("Save error:", err);
        throw new Error("Save failed");
      }

      toast.success("Profile updated!");
      router.push(`/profile/${user?.id}?from=dashboard`);
      router.refresh();
    } catch (err) {
      console.error("Error saving profile:", err);
      toast.error("Could not save profile.");
    } finally {
      setIsSaving(false);
    }
  };

  const inputClass =
    "w-full bg-gray-950 border border-gray-800 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition";
  const labelClass = "block text-xs font-medium text-gray-400 mb-1.5";

  return (
    <main className="min-h-screen bg-gray-950 text-white pt-28 pb-20 px-4">
      <div className="max-w-2xl mx-auto">
        {user?.id && (
          <Link
            href={`/profile/${user.id}?from=dashboard`}
            className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white mb-6 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Profile
          </Link>
        )}

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-1">
            Edit Profile
          </h1>
          <p className="text-sm text-gray-400 mb-8">
            Manage your community identity and privacy settings.
          </p>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Privacy Toggle */}
            <div className="bg-gray-950/70 border border-gray-800 rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 mt-0.5">
                  {form.isPrivate ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <Globe className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">
                    Private Profile 
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {form.isPrivate
                      ? "Your school, target agency, and discussion history are hidden when others click your username."
                      : "Other logged-in members can view your school, target agency, and recent posts."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={form.isPrivate}
                onClick={() =>
                  setForm((prev) => ({ ...prev, isPrivate: !prev.isPrivate }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  form.isPrivate ? "bg-blue-600" : "bg-gray-700"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    form.isPrivate ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Public Profile Details */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-blue-400">
                Community Profile
              </h2>

              <div>
                <label className={labelClass}>Role / Occupation</label>
                <select
                  name="occupation"
                  value={form.occupation}
                  onChange={handleChange}
                  required
                  className={inputClass}
                >
                  <option value="">Select Occupation</option>
                  {OCCUPATIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {form.occupation === "Student" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>School</label>
                    <input
                      name="school"
                      placeholder="e.g., City College of New York"
                      value={form.school}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Major</label>
                    <input
                      name="major"
                      placeholder="e.g., Electrical Engineering"
                      value={form.major}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Target Agency</label>
                  <select
                    name="aspiration"
                    value={form.aspiration}
                    onChange={handleChange}
                    required
                    className={inputClass}
                  >
                    <option value="">Select Target Agency</option>
                    {ASPIRATIONS.map((asp) => (
                      <option key={asp} value={asp}>
                        {asp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Expertise Level</label>
                  <select
                    name="expertise"
                    value={form.expertise}
                    onChange={handleChange}
                    required
                    className={inputClass}
                  >
                    <option value="">Select Expertise</option>
                    {EXPERTISE_LEVELS.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Private Demographics (Never Displayed Publicly) */}
            <div className="space-y-4 pt-6 border-t border-gray-800">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-gray-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
                  Private Account Info
                </h2>
              </div>
              <p className="text-xs text-gray-500 -mt-2">
                Stored privately for internal program reporting. Never displayed
                on your public profile.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Age</label>
                  <input
                    name="age"
                    type="number"
                    value={form.age}
                    onChange={handleChange}
                    placeholder="Age"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Birthday</label>
                  <input
                    name="birthday"
                    type="date"
                    value={form.birthday}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Gender</label>
                  <select
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">Select Gender</option>
                    {GENDERS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Ethnicity</label>
                  <select
                    name="ethnicity"
                    value={form.ethnicity}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">Select Ethnicity</option>
                    {ETHNICITIES.map((eth) => (
                      <option key={eth} value={eth}>
                        {eth}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Race</label>
                  <select
                    name="race"
                    value={form.race}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">Select Race</option>
                    {RACES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold py-3 rounded-xl transition"
            >
              <Save className="w-4 h-4" />
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}