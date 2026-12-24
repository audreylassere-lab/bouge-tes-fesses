"use client";

import { useEffect, useState } from "react";
import {
  Home,
  ArrowLeft,
  Star,
  Trophy,
  Clock,
  CheckCircle2,
  Plus,
  Trash2,
  Settings,
  Volume2,
  Moon,
  Sun,
} from "lucide-react";

type Child = {
  name: string;
  avatar: string;
  eveningStreak: number;
};

type Mission = {
  id: number;
  name: string;
};

type Session = {
  active: boolean;
  deadline: number;
  missionIndex: number;
  completed: number[];
  nextReminder: number;
  finished: boolean;
};

const initialChildren: Child[] = [
  { name: "Louise", avatar: "🦁", eveningStreak: 0 },
  { name: "Clément", avatar: "🐍", eveningStreak: 0 },
];

const initialBank = {
  morning: [
    "Se lever et faire son lit",
    "Aller aux toilettes",
    "S'habiller",
    "Se brosser les dents",
    "Se coiffer",
    "Prendre son petit-déjeuner",
    "Préparer ses affaires",
  ],
  evening: [
    "Ranger ses jouets",
    "Préparer ses vêtements pour demain",
    "Prendre sa douche",
    "Mettre son pyjama",
    "Se brosser les dents",
    "Préparer son cartable",
    "Lire une histoire",
  ],
};

const emptySession = (): Session => ({
  active: false,
  deadline: 0,
  missionIndex: 0,
  completed: [],
  nextReminder: 90,
  finished: false,
});

export default function HomePage() {
  const [ready, setReady] = useState(false);
  const [children, setChildren] = useState(initialChildren);
  const [bank, setBank] = useState(initialBank);
  const [assignments, setAssignments] = useState<Record<string, string[]>>({});
  const [sessions, setSessions] = useState<Record<string, Session>>({});
  const [page, setPage] = useState("home");
  const [selectedChild, setSelectedChild] = useState(0);
  const [period, setPeriod] = useState<"morning" | "evening">("morning");
  const [adultMode, setAdultMode] = useState(false);
  const [newMission, setNewMission] = useState("");
  const [now, setNow] = useState(Date.now());

  const sessionKey = (child: number, p: string) => `${child}-${p}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem("bouge-tes-fesses-v3");
      if (saved) {
        const data = JSON.parse(saved);
        if (data.children) setChildren(data.children);
        if (data.bank) setBank(data.bank);
        if (data.assignments) setAssignments(data.assignments);
        if (data.sessions) setSessions(data.sessions);
      }
    } catch {
      console.log("Chargement des données impossible");
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(
      "bouge-tes-fesses-v3",
      JSON.stringify({ children, bank, assignments, sessions })
    );
  }, [ready, children, bank, assignments, sessions]);

  function speak(message: string, level = 1) {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const voice = new SpeechSynthesisUtterance(message);
    voice.lang = "fr-FR";
    voice.volume = 1;
    voice.rate = level >= 4 ? 1.2 : level >= 3 ? 1.08 : 0.95;
    voice.pitch = level >= 4 ? 1.25 : 1;

    window.speechSynthesis.speak(voice);
  }

  function celebrate() {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as typeof window & {
          webkitAudioContext?: typeof AudioContext;
        }).webkitAudioContext;

      if (!AudioContextClass) return;

      const audio = new AudioContextClass();
      const notes = [523, 659, 784, 1047, 784, 1047];

      notes.forEach((frequency, index) => {
        const oscillator = audio.createOscillator();
        const volume = audio.createGain();

        oscillator.frequency.value = frequency;
        oscillator.type = "sine";

        volume.gain.setValueAtTime(0.001, audio.currentTime + index * 0.22);
        volume.gain.exponentialRampToValueAtTime(
          0.2,
          audio.currentTime + index * 0.22 + 0.03
        );
        volume.gain.exponentialRampToValueAtTime(
          0.001,
          audio.currentTime + index * 0.22 + 0.2
        );

        oscillator.connect(volume);
        volume.connect(audio.destination);

        oscillator.start(audio.currentTime + index * 0.22);
        oscillator.stop(audio.currentTime + index * 0.22 + 0.22);
      });
    } catch {
      console.log("Son indisponible");
    }
  }

  useEffect(() => {
    if (!ready) return;

    const interval = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);

      setSessions((previous) => {
        const updated = { ...previous };

        Object.entries(previous).forEach(([key, session]) => {
          if (!session.active) return;

          const childIndex = Number(key.split("-")[0]);
          const child = children[childIndex];
          const p = key.split("-")[1] as "morning" | "evening";
          const missions = assignments[key] || [];

          if (!missions.length) return;

          const elapsed = Math.floor(
            (currentTime - (session.deadline - 600000)) / 1000
          );

          if (currentTime >= session.deadline) {
            speak("Temps écoulé ! On passe à la suite !", 4);

            const nextIndex = session.missionIndex + 1;

            if (nextIndex >= missions.length) {
              updated[key] = {
                ...session,
                active: false,
                finished: true,
              };

              if (p === "evening") {
                setChildren((old) =>
                  old.map((item, index) =>
                    index === childIndex
                      ? {
                          ...item,
                          eveningStreak: item.eveningStreak + 1,
                        }
                      : item
                  )
                );
              }

              celebrate();
            } else {
              updated[key] = {
                ...session,
                missionIndex: nextIndex,
                deadline: currentTime + 600000,
                nextReminder: 90,
                completed: [...session.completed, session.missionIndex],
              };

              speak(
                "Bravo ! Maintenant : " + missions[nextIndex],
                1
              );
            }
            return;
          }

          if (elapsed >= session.nextReminder && elapsed < 600) {
            const reminderLevel =
              elapsed >= 540 ? 4 : elapsed >= 360 ? 3 : elapsed >= 180 ? 2 : 1;

            const messages = [
              "Allez, on continue !",
              "Attention, il faut avancer !",
              "On se dépêche un peu maintenant !",
              "ALLEZ ! Il faut terminer cette mission !",
            ];

            speak(
              child.name +
                ", tu dois toujours : " +
                missions[session.missionIndex] +
                ". " +
                messages[reminderLevel - 1],
              reminderLevel
            );

            updated[key] = {
              ...session,
              nextReminder: session.nextReminder + 90,
            };
          }
        });

        return updated;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [ready, children, assignments]);

  function startSession() {
    const key = sessionKey(selectedChild, period);
    const missions = assignments[key] || [];

    if (!missions.length) {
      alert("Il faut d'abord choisir des missions !");
      return;
    }

    setSessions((old) => ({
      ...old,
      [key]: {
        active: true,
        deadline: Date.now() + 600000,
        missionIndex: 0,
        completed: [],
        nextReminder: 90,
        finished: false,
      },
    }));

    speak("Top départ ! C'est parti !", 1);
  }

  function completeMission() {
    const key = sessionKey(selectedChild, period);
    const session = sessions[key] || emptySession();
    const missions = assignments[key] || [];

    const nextIndex = session.missionIndex + 1;

    if (nextIndex >= missions.length) {
      setSessions((old) => ({
        ...old,
        [key]: {
          ...session,
          active: false,
          finished: true,
          completed: [...session.completed, session.missionIndex],
        },
      }));

      if (period === "evening") {
        setChildren((old) =>
          old.map((child, index) =>
            index === selectedChild
              ? { ...child, eveningStreak: child.eveningStreak + 1 }
              : child
          )
        );
      }

      celebrate();
      speak("Félicitations ! Toutes les missions sont terminées !", 2);
    } else {
      setSessions((old) => ({
        ...old,
        [key]: {
          ...session,
          missionIndex: nextIndex,
          deadline: Date.now() + 600000,
          nextReminder: 90,
          completed: [...session.completed, session.missionIndex],
        },
      }));

      speak("Bravo ! Mission suivante : " + missions[nextIndex], 1);
    }
  }

  function toggleMission(mission: string) {
    const key = sessionKey(selectedChild, period);

    setAssignments((old) => {
      const current = old[key] || [];
      const updated = current.includes(mission)
        ? current.filter((item) => item !== mission)
        : [...current, mission];

      return { ...old, [key]: updated };
    });
  }

  function addMission() {
    const value = newMission.trim();
    if (!value) return;

    setBank((old) => ({
      ...old,
      [period]: [...old[period], value],
    }));

    setNewMission("");
  }

  function formatTime(milliseconds: number) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  }

  if (!ready) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        Chargement...
      </main>
    );
  }

  const key = sessionKey(selectedChild, period);
  const session = sessions[key] || emptySession();
  const missions = assignments[key] || [];
  const currentMission = missions[session.missionIndex];
  const remaining = session.active ? session.deadline - now : 600000;

  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-100 via-white to-orange-100 p-4 text-slate-800">
      <div className="max-w-xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <button
            onClick={() => {
              setPage("home");
              setAdultMode(false);
            }}
            className="bg-white rounded-full p-3 shadow"
          >
            <Home />
          </button>

          <h1 className="text-2xl font-black text-indigo-700 text-center">
            Bouge tes fesses !
          </h1>

          <button
            onClick={() => setAdultMode(!adultMode)}
            className="bg-white rounded-full p-3 shadow"
          >
            <Settings />
          </button>
        </header>

        {page === "home" && (
          <>
            <div className="text-center mb-6">
              <h2 className="text-3xl font-black mb-2">
                Coucou les champions !
              </h2>
              <p className="text-slate-600">
                Qui va relever le défi aujourd'hui ?
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {children.map((child, index) => (
                <button
                  key={child.name}
                  onClick={() => {
                    setSelectedChild(index);
                    setPage("child");
                  }}
                  className="bg-white rounded-3xl p-5 shadow-lg border-2 border-white hover:border-indigo-300"
                >
                  <div className="text-7xl mb-3">{child.avatar}</div>
                  <div className="text-2xl font-black">{child.name}</div>
                  <div className="text-sm text-yellow-600 mt-2">
                    <Star className="inline" size={16} />{" "}
                    {child.eveningStreak} soirées réussies
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-8 bg-white rounded-3xl p-5 shadow">
              <h3 className="text-xl font-bold mb-2">
                <Trophy className="inline text-yellow-500 mr-2" />
                Le défi des 10 soirées
              </h3>
              <p className="text-slate-600">
                Dix soirées réussies pour gagner le droit de demander une
                récompense à maman !
              </p>
            </div>
          </>
        )}

        {page === "child" && (
          <>
            <button
              onClick={() => setPage("home")}
              className="flex items-center gap-2 mb-5 text-indigo-700 font-bold"
            >
              <ArrowLeft size={20} /> Retour
            </button>

            <div className="text-center mb-6">
              <div className="text-7xl">{children[selectedChild].avatar}</div>
              <h2 className="text-3xl font-black">
                {children[selectedChild].name}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <button
                onClick={() => setPeriod("morning")}
                className={`rounded-2xl p-4 font-bold ${
                  period === "morning"
                    ? "bg-orange-400 text-white"
                    : "bg-white"
                }`}
              >
                <Sun className="mx-auto mb-1" />
                Matin
              </button>

              <button
                onClick={() => setPeriod("evening")}
                className={`rounded-2xl p-4 font-bold ${
                  period === "evening"
                    ? "bg-indigo-600 text-white"
                    : "bg-white"
                }`}
              >
                <Moon className="mx-auto mb-1" />
                Soir
              </button>
            </div>

            {adultMode ? (
              <section className="bg-white rounded-3xl p-5 shadow-lg mb-5">
                <h3 className="text-xl font-black mb-3">
                  Choisir les missions
                </h3>

                {bank[period].map((mission) => (
                  <label
                    key={mission}
                    className="flex items-center gap-3 py-3 border-b"
                  >
                    <input
                      type="checkbox"
                      checked={missions.includes(mission)}
                      onChange={() => toggleMission(mission)}
                      className="w-5 h-5"
                    />
                    <span>{mission}</span>
                  </label>
                ))}

                <div className="flex gap-2 mt-4">
                  <input
                    value={newMission}
                    onChange={(event) => setNewMission(event.target.value)}
                    placeholder="Nouvelle mission..."
                    className="min-w-0 flex-1 border rounded-xl px-3 py-2"
                  />
                  <button
                    onClick={addMission}
                    className="bg-indigo-600 text-white rounded-xl p-3"
                  >
                    <Plus />
                  </button>
                </div>

                <button
                  onClick={() => setAdultMode(false)}
                  className="w-full mt-4 bg-indigo-600 text-white rounded-xl p-3 font-bold"
                >
                  Terminer
                </button>
              </section>
            ) : (
              <>
                <section className="bg-white rounded-3xl p-5 shadow-lg mb-5">
                  <h3 className="text-xl font-black mb-3">
                    Mes missions {period === "morning" ? "du matin" : "du soir"}
                  </h3>

                  {missions.length === 0 ? (
                    <p className="text-slate-500">
                      Aucune mission choisie pour le moment.
                    </p>
                  ) : (
                    missions.map((mission, index) => (
                      <div
                        key={`${mission}-${index}`}
                        className={`flex items-center gap-3 py-3 border-b ${
                          session.completed.includes(index)
                            ? "text-green-600"
                            : ""
                        }`}
                      >
                        <CheckCircle2
                          className={
                            session.completed.includes(index)
                              ? "text-green-500"
                              : "text-slate-300"
                          }
                        />
                        <span
                          className={
                            session.completed.includes(index)
                              ? "line-through"
                              : ""
                          }
                        >
                          {mission}
                        </span>
                      </div>
                    ))
                  )}
                </section>

                {session.finished ? (
                  <div className="bg-yellow-100 rounded-3xl p-6 text-center shadow">
                    <div className="text-6xl mb-3">🏆</div>
                    <h3 className="text-2xl font-black">
                      Bravo {children[selectedChild].name} !
                    </h3>
                    Toutes les missions sont terminées !
                  </div>
                ) : (
                  <section className="bg-white rounded-3xl p-6 shadow-lg text-center">
                    {session.active ? (
                      <>
                        <div className="text-sm font-bold text-indigo-600 mb-2">
                          MISSION EN COURS
                        </div>
                        <h3 className="text-2xl font-black mb-4">
                          {currentMission}
                        </h3>
                        <div className="text-5xl font-black text-indigo-700 mb-5 tabular-nums">
                          {formatTime(remaining)}
                        </div>
                        <div className="text-slate-500 mb-4">
                          Mission {session.missionIndex + 1} sur{" "}
                          {missions.length}
                        </div>
                        <button
                          onClick={completeMission}
                          className="w-full bg-green-500 text-white rounded-2xl p-4 text-xl font-black"
                        >
                          <CheckCircle2 className="inline mr-2" />
                          Mission terminée !
                        </button>
                      </>
                    ) : (
                      <>
                        <Clock
                          size={48}
                          className="mx-auto text-indigo-500 mb-3"
                        />
                        <h3 className="text-xl font-black mb-4">
                          Prêt pour le défi ?
                        </h3>
                        <button
                          onClick={startSession}
                          disabled={missions.length === 0}
                          className="w-full bg-indigo-600 disabled:bg-slate-300 text-white rounded-2xl p-4 text-xl font-black"
                        >
                          TOP DÉPART !
                        </button>
                      </>
                    )}
                  </section>
                )}
              </>
            )}

            {period === "evening" && (
              <section className="bg-white rounded-3xl p-5 shadow mt-5 text-center">
                <div className="text-5xl mb-2">🤱</div>
                <h3 className="text-xl font-black">
                  La récompense de maman
                </h3>
                <p className="text-slate-600 mb-3">
                  {children[selectedChild].eveningStreak} soirée(s) réussie(s)
                  sur 10
                </p>

                <div className="flex gap-1 mb-3">
                  {Array.from({ length: 10 }).map((_, index) => (
                    <div
                      key={index}
                      className={`h-3 flex-1 rounded-full ${
                        index < children[selectedChild].eveningStreak
                          ? "bg-yellow-400"
                          : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>

                {children[selectedChild].eveningStreak >= 10 ? (
                  <p className="font-bold text-green-600">
                    Tu peux demander une récompense à maman !
                  </p>
                ) : (
                  <p className="text-sm text-slate-500">
                    Encore{" "}
                    {10 - children[selectedChild].eveningStreak} soirée(s) !
                  </p>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
