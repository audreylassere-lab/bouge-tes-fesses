
"use client";

import { useEffect, useRef, useState } from "react";
import {
  Settings,
  Sun,
  Moon,
  Plus,
  CheckCircle2,
  Trophy,
  Volume2,
  Play,
  Users,
  RotateCcw,
} from "lucide-react";

type Period = "morning" | "evening";

type Avatar = {
  face: string;
  eyes: string;
  hair: string;
  nose: string;
};

type Child = {
  id: string;
  name: string;
  avatar: Avatar;
  morningWins: number;
  eveningWins: number;
};

type Session = {
  active: boolean;
  deadline: number;
  missionIndex: number;
  completed: number[];
  nextReminderAt: number;
  finished: boolean;
};

const defaultAvatar: Avatar = {
  face: "🙂",
  eyes: "👀",
  hair: "🦱",
  nose: "👃",
};

const initialChildren: Child[] = [
  {
    id: "louise",
    name: "Louise",
    avatar: {
      face: "🦁",
      eyes: "👀",
      hair: "🦱",
      nose: "👃",
    },
    morningWins: 0,
    eveningWins: 0,
  },
  {
    id: "clement",
    name: "Clément",
    avatar: {
      face: "🐍",
      eyes: "👀",
      hair: "〰️",
      nose: "👃",
    },
    morningWins: 0,
    eveningWins: 0,
  },
];

const initialBank: Record<Period, string[]> = {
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
    "Prendre sa douche",
    "Mettre son pyjama",
    "Se brosser les dents",
    "Préparer ses affaires pour demain",
    "Lire une histoire",
  ],
};

function makeDefaultAssignments(children: Child[]) {
  const result: Record<string, string[]> = {};

  children.forEach((child) => {
    result[`${child.id}:morning`] = [...initialBank.morning];
    result[`${child.id}:evening`] = [...initialBank.evening];
  });

  return result;
}

function emptySession(): Session {
  return {
    active: false,
    deadline: 0,
    missionIndex: 0,
    completed: [],
    nextReminderAt: 0,
    finished: false,
  };
}

function AvatarView({
  avatar,
  size = "large",
}: {
  avatar: Avatar;
  size?: "small" | "large";
}) {
  return (
    <div
      className={`relative flex items-center justify-center rounded-full bg-white border-4 border-white shadow ${
        size === "large" ? "w-24 h-24" : "w-14 h-14"
      }`}
    >
      <span className={size === "large" ? "text-5xl" : "text-3xl"}>
        {avatar.face}
      </span>
      <span className="absolute -top-1 right-1 text-xl">
        {avatar.hair}
      </span>
      <span className="absolute bottom-3 left-1 text-sm">
        {avatar.eyes}
      </span>
      <span className="absolute bottom-1 right-2 text-sm">
        {avatar.nose}
      </span>
    </div>
  );
}

function formatTime(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

// Voix : chargement du plugin uniquement sur le téléphone.
async function speak(message: string, urgent = false) {
  if (typeof window === "undefined") return;

  try {
    const { TextToSpeech } = await import(
      "@capacitor-community/text-to-speech"
    );

    await TextToSpeech.speak({
      text: message,
      lang: "fr-FR",
      rate: urgent ? 1.15 : 0.95,
      pitch: urgent ? 1.15 : 1,
      volume: 1,
      queueStrategy: 1,
    });
  } catch {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(message);
      utterance.lang = "fr-FR";
      utterance.volume = 1;
      utterance.rate = urgent ? 1.15 : 0.95;

      window.speechSynthesis.speak(utterance);
    }
  }
}

// Alarme sonore.
function playAlarm() {
  if (typeof window === "undefined") return;

  try {
    const AudioClass =
      window.AudioContext ||
      (window as typeof window & {
        webkitAudioContext?: typeof AudioContext;
      }).webkitAudioContext;

    if (!AudioClass) return;

    const audio = new AudioClass();

    [0, 0.3, 0.6].forEach((delay) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();

      oscillator.type = "square";
      oscillator.frequency.value = 880;
      gain.gain.value = 0.16;

      oscillator.connect(gain);
      gain.connect(audio.destination);

      oscillator.start(audio.currentTime + delay);
      oscillator.stop(audio.currentTime + delay + 0.18);
    });
  } catch {
    // L'annonce vocale reste disponible si le son est bloqué.
  }
}

export default function HomePage() {
  const [ready, setReady] = useState(false);
  const [children, setChildren] = useState<Child[]>(initialChildren);
  const [bank, setBank] = useState<Record<Period, string[]>>(initialBank);
  const [assignments, setAssignments] = useState<Record<string, string[]>>(
    makeDefaultAssignments(initialChildren)
  );
  const [sessions, setSessions] = useState<Record<string, Session>>({});
  const [period, setPeriod] = useState<Period>("morning");
  const [parentMode, setParentMode] = useState(false);
  const [newMission, setNewMission] = useState("");
  const [newChildName, setNewChildName] = useState("");
  const [newAvatar, setNewAvatar] = useState<Avatar>(defaultAvatar);
  const [now, setNow] = useState(Date.now());

  const sessionsRef = useRef(sessions);
  const childrenRef = useRef(children);
  const assignmentsRef = useRef(assignments);

  sessionsRef.current = sessions;
  childrenRef.current = children;
  assignmentsRef.current = assignments;

  function keyFor(childId: string, p: Period) {
    return `${childId}:${p}`;
  }

  // Chargement des données sauvegardées.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("bouge-tes-fesses-v4");

      if (saved) {
        const data = JSON.parse(saved);

        if (data.children) setChildren(data.children);
        if (data.bank) setBank(data.bank);
        if (data.assignments) setAssignments(data.assignments);
        if (data.sessions) setSessions(data.sessions);
      }
    } catch {
      console.log("Impossible de charger les données.");
    }

    setReady(true);
  }, []);

  // Sauvegarde automatique.
  useEffect(() => {
    if (!ready) return;

    localStorage.setItem(
      "bouge-tes-fesses-v4",
      JSON.stringify({ children, bank, assignments, sessions })
    );
  }, [ready, children, bank, assignments, sessions]);

  // Moteur des chronomètres.
  useEffect(() => {
    if (!ready || typeof window === "undefined") return;

    const interval = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);

      const currentSessions = sessionsRef.current;
      const currentChildren = childrenRef.current;
      const currentAssignments = assignmentsRef.current;

      const updatedSessions = { ...currentSessions };
      const updatedChildren = [...currentChildren];

      let sessionsChanged = false;
      let childrenChanged = false;

      Object.entries(currentSessions).forEach(([key, session]) => {
        if (!session.active) return;

        const [childId, periodName] = key.split(":");

        const childIndex = currentChildren.findIndex(
          (child) => child.id === childId
        );

        const child = currentChildren[childIndex];

        if (!child) return;

        const p = periodName as Period;
        const missions = currentAssignments[key] || [];
        const currentTask = missions[session.missionIndex];

        if (!currentTask) return;

        // Fin des dix minutes.
        if (currentTime >= session.deadline) {
          const nextIndex = session.missionIndex + 1;

          if (nextIndex >= missions.length) {
            updatedSessions[key] = {
              ...session,
              active: false,
              finished: true,
              completed: [...session.completed, session.missionIndex],
            };

            updatedChildren[childIndex] = {
              ...child,
              morningWins:
                p === "morning"
                  ? child.morningWins + 1
                  : child.morningWins,
              eveningWins:
                p === "evening"
                  ? child.eveningWins + 1
                  : child.eveningWins,
            };

            speak(
              `${child.name}, bravo ! Toutes tes missions sont terminées !`
            );
          } else {
            updatedSessions[key] = {
              ...session,
              missionIndex: nextIndex,
              deadline: currentTime + 600000,
              nextReminderAt: currentTime + 90000,
              completed: [...session.completed, session.missionIndex],
            };

            speak(
              `${child.name}, tes dix minutes sont terminées. Mission suivante : ${missions[nextIndex]}.`
            );
          }

          sessionsChanged = true;
          childrenChanged = true;
          return;
        }

        const elapsed = 600000 - (session.deadline - currentTime);

        // Alerte à neuf minutes.
        if (elapsed >= 540000 && elapsed < 541000) {
          playAlarm();

          speak(
            `${child.name} ! Attention ! Il ne reste qu'une minute pour terminer : ${currentTask} !`,
            true
          );
        }

        // Rappels toutes les 90 secondes.
        if (currentTime >= session.nextReminderAt) {
          const elapsedSeconds = Math.floor(elapsed / 1000);

          const message =
            elapsedSeconds >= 450
              ? `${child.name}, dépêche-toi ! Tu dois terminer : ${currentTask} !`
              : `${child.name}, rappelle-toi ta mission : ${currentTask}. Continue !`;

          speak(message, elapsedSeconds >= 450);

          updatedSessions[key] = {
            ...session,
            nextReminderAt: session.nextReminderAt + 90000,
          };

          sessionsChanged = true;
        }
      });

      if (sessionsChanged) setSessions(updatedSessions);
      if (childrenChanged) setChildren(updatedChildren);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [ready]);

  // Démarrer une routine.
  function startSession(child: Child) {
    const key = keyFor(child.id, period);
    const missions = assignments[key] || [];

    if (!missions.length) {
      alert("Les parents doivent d'abord choisir les missions.");
      return;
    }

    setSessions((old) => ({
      ...old,
      [key]: {
        active: true,
        deadline: Date.now() + 600000,
        missionIndex: 0,
        completed: [],
        nextReminderAt: Date.now() + 90000,
        finished: false,
      },
    }));

    speak(
      `${child.name}, top départ ! Ta mission est : ${missions[0]} !`
    );
  }

  // Terminer manuellement une mission.
  function finishMission(child: Child) {
    const key = keyFor(child.id, period);
    const session = sessions[key] || emptySession();
    const missions = assignments[key] || [];
    const nextIndex = session.missionIndex + 1;

    if (!missions.length) return;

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

      setChildren((old) =>
        old.map((item) =>
          item.id === child.id
            ? {
                ...item,
                morningWins:
                  period === "morning"
                    ? item.morningWins + 1
                    : item.morningWins,
                eveningWins:
                  period === "evening"
                    ? item.eveningWins + 1
                    : item.eveningWins,
              }
            : item
        )
      );

      playAlarm();

      speak(
        `${child.name}, félicitations ! Toutes tes missions du ${
          period === "morning" ? "matin" : "soir"
        } sont terminées !`
      );
    } else {
      setSessions((old) => ({
        ...old,
        [key]: {
          ...session,
          active: true,
          missionIndex: nextIndex,
          deadline: Date.now() + 600000,
          nextReminderAt: Date.now() + 90000,
          completed: [...session.completed, session.missionIndex],
        },
      }));

      speak(
        `${child.name}, bravo ! Maintenant, tu dois : ${missions[nextIndex]}.`
      );
    }
  }

  // Choisir ou retirer une mission.
  function toggleMission(child: Child, mission: string) {
    const key = keyFor(child.id, period);

    setAssignments((old) => {
      const current = old[key] || [];

      return {
        ...old,
        [key]: current.includes(mission)
          ? current.filter((item) => item !== mission)
          : [...current, mission],
      };
    });
  }

  // Ajouter une mission à la banque.
  function addMission() {
    const value = newMission.trim();
    if (!value) return;

    setBank((old) => ({
      ...old,
      [period]: [...old[period], value],
    }));

    setNewMission("");
  }

  // Ajouter un enfant.
  function addChild() {
    const name = newChildName.trim();

    if (!name) {
      alert("Entre le prénom de l'enfant.");
      return;
    }

    const child: Child = {
      id: `child-${Date.now()}`,
      name,
      avatar: newAvatar,
      morningWins: 0,
      eveningWins: 0,
    };

    setChildren((old) => [...old, child]);

    setAssignments((old) => ({
      ...old,
      [`${child.id}:morning`]: [...bank.morning],
      [`${child.id}:evening`]: [...bank.evening],
    }));

    setNewChildName("");
    setNewAvatar(defaultAvatar);
  }

  // Recommencer une routine.
  function resetSession(child: Child) {
    const key = keyFor(child.id, period);

    setSessions((old) => ({
      ...old,
      [key]: emptySession(),
    }));
  }

  if (!ready) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-orange-50">
        Chargement de Bouge tes fesses...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-indigo-50 p-3 sm:p-6 text-slate-800">
      <div className="max-w-5xl mx-auto">
        <header className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-indigo-800">
              Bouge tes fesses !
            </h1>
            <p className="text-sm text-slate-500">
              Les défis des champions
            </p>
          </div>

          <button
            onClick={() => setParentMode(!parentMode)}
            className="flex items-center gap-2 rounded-2xl bg-white border border-slate-200 px-4 py-3 shadow-sm font-bold"
          >
            <Settings size={19} />
            Parents
          </button>
        </header>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            onClick={() => setPeriod("morning")}
            className={`rounded-2xl p-4 font-black flex items-center justify-center gap-2 ${
              period === "morning"
                ? "bg-orange-400 text-white shadow-lg"
                : "bg-white text-slate-600"
            }`}
          >
            <Sun />
            MATIN
          </button>

          <button
            onClick={() => setPeriod("evening")}
            className={`rounded-2xl p-4 font-black flex items-center justify-center gap-2 ${
              period === "evening"
                ? "bg-indigo-600 text-white shadow-lg"
                : "bg-white text-slate-600"
            }`}
          >
            <Moon />
            SOIR
          </button>
        </div>

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-black">
            {period === "morning"
              ? "Les missions du matin"
              : "Les missions du soir"}
          </h2>

          <span className="text-xs text-slate-500">
            {children.length} enfant(s)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {children.map((child) => {
            const key = keyFor(child.id, period);
            const session = sessions[key] || emptySession();
            const missions = assignments[key] || [];

            const remaining = session.active
              ? session.deadline - now
              : 600000;

            const currentMission = missions[session.missionIndex];
            const completedCount = session.completed.length;

            return (
              <section
                key={child.id}
                className="bg-white rounded-3xl shadow-lg border border-slate-100 p-4 sm:p-5"
              >
                <div className="flex items-center gap-3 mb-4">
                  <AvatarView avatar={child.avatar} />

                  <div className="min-w-0 flex-1">
                    <h3 className="text-2xl font-black truncate">
                      {child.name}
                    </h3>

                    <p className="text-sm text-slate-500">
                      {missions.length} missions prévues
                    </p>
                  </div>

                  <div className="text-right text-xs text-slate-500">
                    <Trophy size={20} className="ml-auto text-yellow-500 mb-1" />
                    <div>
                      {period === "morning"
                        ? child.morningWins
                        : child.eveningWins}
                    </div>
                    <div>réussites</div>
                  </div>
                </div>

                {parentMode ? (
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <h4 className="font-black mb-2">
                      Choisir les missions de {child.name}
                    </h4>

                    {bank[period].map((mission) => (
                      <label
                        key={mission}
                        className="flex items-center gap-3 py-2 border-b border-slate-200 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={missions.includes(mission)}
                          onChange={() => toggleMission(child, mission)}
                          className="w-5 h-5 accent-indigo-600"
                        />

                        <span>{mission}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="rounded-2xl bg-indigo-50 p-4 text-center mb-3">
                      {session.finished ? (
                        <>
                          <div className="text-4xl mb-2">🏆</div>

                          <h4 className="text-xl font-black text-green-700">
                            Bravo {child.name} !
                          </h4>

                          <p className="text-sm text-slate-600">
                            Toutes les missions sont terminées !
                          </p>
                        </>
                      ) : session.active ? (
                        <>
                          <p className="text-xs font-black text-indigo-600 mb-2">
                            MISSION EN COURS
                          </p>

                          <h4 className="font-black text-lg min-h-12">
                            {currentMission}
                          </h4>

                          <div className="text-5xl font-black text-indigo-700 my-3 tabular-nums">
                            {formatTime(remaining)}
                          </div>

                          <p className="text-xs text-slate-500">
                            Mission {session.missionIndex + 1} sur{" "}
                            {missions.length}
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="text-4xl mb-2">🚀</div>

                          <h4 className="text-lg font-black">
                            Prêt(e), {child.name} ?
                          </h4>

                          <p className="text-sm text-slate-500">
                            Chaque mission dure 10 minutes.
                          </p>

                          <div className="text-4xl font-black text-indigo-700 my-3">
                            10:00
                          </div>
                        </>
                      )}
                    </div>

                    {session.active ? (
                      <button
                        onClick={() => finishMission(child)}
                        className="w-full rounded-2xl bg-green-500 hover:bg-green-600 text-white font-black p-4 flex justify-center items-center gap-2"
                      >
                        <CheckCircle2 />
                        Mission terminée !
                      </button>
                    ) : session.finished ? (
                      <button
                        onClick={() => resetSession(child)}
                        className="w-full rounded-2xl bg-indigo-600 text-white font-bold p-3 flex items-center justify-center gap-2"
                      >
                        <RotateCcw size={18} />
                        Recommencer
                      </button>
                    ) : (
                      <button
                        onClick={() => startSession(child)}
                        disabled={missions.length === 0}
                        className="w-full rounded-2xl bg-indigo-600 disabled:bg-slate-300 text-white font-black p-4 flex justify-center items-center gap-2"
                      >
                        <Play fill="white" />
                        TOP DÉPART !
                      </button>
                    )}

                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-slate-500 mb-2">
                        <span>Progression</span>
                        <span>
                          {completedCount} / {missions.length}
                        </span>
                      </div>

                      <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full transition-all"
                          style={{
                            width: `${
                              missions.length
                                ? (completedCount / missions.length) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  </>
                )}
              </section>
            );
          })}
        </div>

        {parentMode && (
          <section className="mt-6 bg-white rounded-3xl p-5 shadow-lg border border-slate-100">
            <h2 className="text-xl font-black mb-4 flex items-center gap-2">
              <Settings />
              Espace parents
            </h2>

            <h3 className="font-bold mb-2">
              Ajouter une mission à la banque
            </h3>

            <div className="flex gap-2 mb-6">
              <input
                value={newMission}
                onChange={(event) => setNewMission(event.target.value)}
                placeholder="Exemple : ranger ses chaussures"
                className="min-w-0 flex-1 rounded-xl border p-3"
              />

              <button
                onClick={addMission}
                className="bg-indigo-600 text-white rounded-xl px-4"
              >
                <Plus />
              </button>
            </div>

            <h3 className="font-bold mb-3 flex items-center gap-2">
              <Users />
              Ajouter un enfant
            </h3>

            <input
              value={newChildName}
              onChange={(event) => setNewChildName(event.target.value)}
              placeholder="Prénom de l'enfant"
              className="w-full rounded-xl border p-3 mb-4"
            />

            <div className="bg-slate-50 rounded-2xl p-4 mb-4">
              <p className="font-bold mb-3">Construire son avatar</p>

              <div className="flex justify-center mb-4">
                <AvatarView avatar={newAvatar} />
              </div>

              <p className="text-sm font-semibold mb-2">Visage</p>

              <div className="flex flex-wrap gap-2 mb-4">
                {[
                  "🙂",
                  "😊",
                  "😎",
                  "🥰",
                  "🦁",
                  "🐯",
                  "🐸",
                  "🐵",
                  "🐼",
                  "🐻",
                  "🐍",
                ].map((value) => (
                  <button
                    key={value}
                    onClick={() =>
                      setNewAvatar((old) => ({ ...old, face: value }))
                    }
                    className={`text-2xl p-2 rounded-xl ${
                      newAvatar.face === value
                        ? "bg-indigo-200"
                        : "bg-white"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>

              <p className="text-sm font-semibold mb-2">Yeux</p>

              <div className="flex flex-wrap gap-2 mb-4">
                {["👀", "😉", "😎", "😍", "🤩", "🥹"].map((value) => (
                  <button
                    key={value}
                    onClick={() =>
                      setNewAvatar((old) => ({ ...old, eyes: value }))
                    }
                    className={`text-2xl p-2 rounded-xl ${
                      newAvatar.eyes === value
                        ? "bg-indigo-200"
                        : "bg-white"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>

              <p className="text-sm font-semibold mb-2">Coiffure</p>

              <div className="flex flex-wrap gap-2 mb-4">
                {["〰️", "🦱", "🦰", "🦳", "💇", "🎀", "🧢", "👑"].map(
                  (value) => (
                    <button
                      key={value}
                      onClick={() =>
                        setNewAvatar((old) => ({ ...old, hair: value }))
                      }
                      className={`text-2xl p-2 rounded-xl ${
                        newAvatar.hair === value
                          ? "bg-indigo-200"
                          : "bg-white"
                      }`}
                    >
                      {value}
                    </button>
                  )
                )}
              </div>

              <p className="text-sm font-semibold mb-2">Nez</p>

              <div className="flex flex-wrap gap-2">
                {["👃", "🐽", "•", "♥️"].map((value) => (
                  <button
                    key={value}
                    onClick={() =>
                      setNewAvatar((old) => ({ ...old, nose: value }))
                    }
                    className={`text-2xl p-2 rounded-xl ${
                      newAvatar.nose === value
                        ? "bg-indigo-200"
                        : "bg-white"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={addChild}
              className="w-full bg-green-600 text-white rounded-2xl p-4 font-black"
            >
              <Plus className="inline mr-2" />
              Ajouter cet enfant
            </button>

            <button
              onClick={() => setParentMode(false)}
              className="w-full mt-3 bg-slate-100 rounded-2xl p-3 font-bold"
            >
              Fermer l'espace parents
            </button>
          </section>
        )}

        {!parentMode && (
          <div className="mt-6 rounded-3xl bg-white p-4 shadow text-center">
            <Volume2 className="mx-auto text-indigo-600 mb-2" />

            <p className="font-bold">
              Les rappels parlent toujours à l'enfant concerné.
            </p>

            <p className="text-xs text-slate-500 mt-1">
              Les chronomètres sont indépendants. Laisse l'application ouverte
              pour les rappels.
            </p>
          </div>
        )}

        <footer className="text-center text-xs text-slate-400 py-6">
          Bouge tes fesses ! · Les champions du quotidien
        </footer>
      </div>
    </main>
  );
}
