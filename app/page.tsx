
"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Star,
  Trophy,
  CheckCircle2,
  Footprints,
  Clock,
  Plus,
  Settings,
  Sun,
  Moon,
  Heart,
  Play,
} from "lucide-react";

type Mission = {
  id: string;
  name: string;
  period: "matin" | "soir";
  custom?: boolean;
};

type Child = {
  name: string;
  morning: string[];
  evening: string[];
  streak: number;
  reward: boolean;
};

type Session = {
  done: string[];
  activeIndex: number;
  deadline: number | null;
  nextReminder: number;
  expired: boolean;
};

type Sessions = Record<string, Session>;

const initialBank: Mission[] = [
  { id: "m1", name: "Faire son lit", period: "matin" },
  { id: "m2", name: "Aller aux toilettes", period: "matin" },
  { id: "m3", name: "S'habiller", period: "matin" },
  { id: "m4", name: "Mettre ses vêtements au sale", period: "matin" },
  { id: "m5", name: "Se brosser les dents", period: "matin" },
  { id: "m6", name: "Se coiffer", period: "matin" },
  { id: "m7", name: "Prendre son petit-déjeuner", period: "matin" },
  { id: "m8", name: "Débarrasser son bol", period: "matin" },
  { id: "m9", name: "Préparer son cartable", period: "matin" },
  { id: "m10", name: "Mettre ses chaussures", period: "matin" },
  { id: "m11", name: "Mettre son manteau", period: "matin" },

  { id: "s1", name: "Ranger ses chaussures", period: "soir" },
  { id: "s2", name: "Ranger ses jouets", period: "soir" },
  { id: "s3", name: "Ranger sa chambre", period: "soir" },
  { id: "s4", name: "Préparer ses vêtements", period: "soir" },
  { id: "s5", name: "Prendre sa douche", period: "soir" },
  { id: "s6", name: "Mettre son pyjama", period: "soir" },
  { id: "s7", name: "Se brosser les dents", period: "soir" },
  { id: "s8", name: "Aller aux toilettes", period: "soir" },
  { id: "s9", name: "Préparer son cartable", period: "soir" },
  { id: "s10", name: "Lire une histoire", period: "soir" },
  { id: "s11", name: "Mettre la table", period: "soir" },
  { id: "s12", name: "Débarrasser la table", period: "soir" },
  { id: "s13", name: "Nourrir l'animal", period: "soir" },
  { id: "s14", name: "Aider à ranger le linge", period: "soir" },
];

const initialChildren: Child[] = [
  {
    name: "Louise",
    morning: ["m1", "m2", "m3", "m5", "m7", "m9", "m10"],
    evening: ["s2", "s3", "s5", "s6", "s7", "s9", "s10"],
    streak: 0,
    reward: false,
  },
  {
    name: "Clément",
    morning: ["m1", "m2", "m3", "m5", "m7", "m9", "m10"],
    evening: ["s2", "s3", "s5", "s6", "s7", "s9", "s10"],
    streak: 0,
    reward: false,
  },
];

function emptySession(): Session {
  return {
    done: [],
    activeIndex: -1,
    deadline: null,
    nextReminder: 90,
    expired: false,
  };
}

function makeKey(index: number, period: "matin" | "soir") {
  return `${index}-${period}`;
}

function speak(message: string, level: number) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();

  const voice = new SpeechSynthesisUtterance(message);
  voice.lang = "fr-FR";
  voice.volume = 1;
  voice.pitch = level === 4 ? 1.25 : 1;
  voice.rate = level === 4 ? 1.2 : 0.95;

  window.speechSynthesis.speak(voice);
}

function alarm() {
  try {
    const audio = new AudioContext();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.type = "sawtooth";
    oscillator.frequency.value = 880;
    oscillator.connect(gain);
    gain.connect(audio.destination);
    gain.gain.value = 0.18;

    oscillator.start();

    window.setTimeout(() => {
      oscillator.stop();
      audio.close();
    }, 1800);
  } catch {
    speak("Attention ! Le temps est écoulé !", 4);
  }
}

function Avatar({ child }: { child: number }) {
  if (child === 0) {
    return (
      <svg viewBox="0 0 120 130" className="w-28 h-28 mx-auto">
        <path d="M22 64 Q10 18 60 12 Q110 18 98 64 L105 119 Q60 132 15 119 Z" fill="#57351f" />
        <ellipse cx="60" cy="60" rx="34" ry="42" fill="#f3c7a7" />
        <path d="M25 48 Q17 9 60 12 Q103 9 95 48 Q80 31 60 32 Q40 31 25 48" fill="#57351f" />
        <path d="M25 55 Q13 83 23 116 L35 119 L34 69 Z" fill="#57351f" />
        <path d="M95 55 Q107 83 97 116 L85 119 L86 69 Z" fill="#57351f" />
        <circle cx="47" cy="61" r="3" fill="#493024" />
        <circle cx="73" cy="61" r="3" fill="#493024" />
        <path d="M51 79 Q60 88 69 79" fill="none" stroke="#a64e55" strokeWidth="3" strokeLinecap="round" />
        <path d="M30 119 Q60 105 90 119 L100 130 L20 130 Z" fill="#ec8eae" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 130" className="w-28 h-28 mx-auto">
      <path d="M24 65 Q12 15 60 12 Q108 15 96 65 L100 118 L20 118 Z" fill="#d5a33c" />
      <ellipse cx="60" cy="60" rx="34" ry="42" fill="#f3c7a7" />
      <path d="M26 48 Q20 12 60 12 Q100 12 94 48 Q78 32 60 32 Q42 32 26 48" fill="#e8bd56" />
      <path d="M26 56 Q18 82 27 109 L37 112 L35 68 Z" fill="#d5a33c" />
      <path d="M94 56 Q102 82 93 109 L83 112 L85 68 Z" fill="#d5a33c" />
      <circle cx="47" cy="61" r="3" fill="#493024" />
      <circle cx="73" cy="61" r="3" fill="#493024" />
      <path d="M51 79 Q60 87 69 79" fill="none" stroke="#a64e55" strokeWidth="3" strokeLinecap="round" />
      <path d="M30 119 Q60 105 90 119 L100 130 L20 130 Z" fill="#65a8d8" />
    </svg>
  );
}

export default function Home() {
  const [children, setChildren] = useState<Child[]>(initialChildren);
  const [bank, setBank] = useState<Mission[]>(initialBank);
  const [sessions, setSessions] = useState<Sessions>({});
  const [page, setPage] = useState<"home" | "child" | "adult">("home");
  const [childIndex, setChildIndex] = useState(0);
  const [period, setPeriod] = useState<"matin" | "soir">("matin");
  const [newMission, setNewMission] = useState("");
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    try {
      const saved = localStorage.getItem("bouge-tes-fesses-v2");
      if (saved) {
        const data = JSON.parse(saved);
        if (data.children) {
          setChildren(
            data.children.map((item: Child, index: number) => ({
              ...item,
              emoji: undefined,
            }))
          );
        }
        if (data.bank) setBank(data.bank);
        if (data.sessions) setSessions(data.sessions);
      }
    } catch {
      // Les données initiales restent disponibles.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(
      "bouge-tes-fesses-v2",
      JSON.stringify({ children, bank, sessions })
    );
  }, [children, bank, sessions, ready]);

  // Un seul moteur gère tous les chronomètres, même depuis l'accueil.
  useEffect(() => {
    if (!ready) return;

    const interval = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);

      setSessions((previous) => {
        let changed = false;
        const updated = { ...previous };

        Object.entries(previous).forEach(([key, session]) => {
          if (session.deadline === null || session.expired) return;

          const remaining = Math.max(
            0,
            Math.ceil((session.deadline - currentTime) / 1000)
          );
          const elapsed = 600 - remaining;

          if (remaining === 0) {
            updated[key] = {
              ...session,
              deadline: null,
              expired: true,
            };
            changed = true;

            const [indexText, sessionPeriod] = key.split("-");
            const index = Number(indexText);

            if (sessionPeriod === "soir") {
              setChildren((previousChildren) =>
                previousChildren.map((item, childNumber) =>
                  childNumber === index ? { ...item, streak: 0 } : item
                )
              );
            }

            alarm();
            return;
          }

          if (elapsed >= session.nextReminder) {
            const reminderNumber = Math.floor(elapsed / 90);
            const [indexText] = key.split("-");
            const index = Number(indexText);
            const selectedPeriod = key.endsWith("-soir") ? "soir" : "matin";
            const selectedIds =
              selectedPeriod === "matin"
                ? children[index]?.morning
                : children[index]?.evening;

            const currentMissions = bank.filter((mission) =>
              selectedIds?.includes(mission.id)
            );
            const task = currentMissions[session.activeIndex];

            if (task) {
              if (elapsed >= 540) {
                speak(
                  `${children[index]?.name || "Attention"} ! ÇA FAIT NEUF MINUTES ! Termine maintenant : ${task.name} !`,
                  4
                );
              } else if (reminderNumber >= 3) {
                speak(
                  `${children[index]?.name || "Attention"}, il faut maintenant faire : ${task.name}. Allez, on s'y met !`,
                  3
                );
              } else if (reminderNumber >= 2) {
                speak(
                  `Allez ${children[index]?.name || ""}, pense à : ${task.name}.`,
                  2
                );
              } else {
                speak(`${task.name}. C'est le moment de t'y mettre !`, 1);
              }
            }

            updated[key] = {
              ...session,
              nextReminder: session.nextReminder + 90,
            };
            changed = true;
          }
        });

        return changed ? updated : previous;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [ready, children, bank]);

  const child = children[childIndex];
  const sessionKey = makeKey(childIndex, period);
  const session = sessions[sessionKey] || emptySession();

  const selectedIds =
    period === "matin" ? child.morning : child.evening;

  const missions = bank.filter((mission) =>
    selectedIds.includes(mission.id)
  );

  const currentMission = missions[session.activeIndex];

  const seconds =
    session.deadline === null
      ? 600
      : Math.max(0, Math.ceil((session.deadline - now) / 1000));

  function updateSession(
    key: string,
    changes: Partial<Session>
  ) {
    setSessions((previous) => ({
      ...previous,
      [key]: {
        ...(previous[key] || emptySession()),
        ...changes,
      },
    }));
  }

  function openChild(index: number) {
    setChildIndex(index);
    setPeriod("matin");
    setPage("child");
  }

  function startMissions() {
    if (missions.length === 0) return;

    const key = sessionKey;
    updateSession(key, {
      done: [],
      activeIndex: 0,
      deadline: Date.now() + 600000,
      nextReminder: 90,
      expired: false,
    });

    // Active la synthèse vocale après le clic de l'enfant.
    speak("Top départ ! C'est parti !", 1);
  }

  function celebrate() {
    try {
      const audio = new AudioContext();
      [523, 659, 784, 1047].forEach((frequency, index) => {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.frequency.value = frequency;
        oscillator.connect(gain);
        gain.connect(audio.destination);
        gain.gain.setValueAtTime(
          0.12,
          audio.currentTime + index * 0.18
        );
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          audio.currentTime + index * 0.18 + 0.3
        );
        oscillator.start(audio.currentTime + index * 0.18);
        oscillator.stop(audio.currentTime + index * 0.18 + 0.3);
      });
    } catch {
      // La validation fonctionne même sans son.
    }
  }

  function completeMission() {
    if (!currentMission || session.expired) return;

    const updatedDone = [...session.done, currentMission.id];

    if (session.activeIndex + 1 < missions.length) {
      updateSession(sessionKey, {
        done: updatedDone,
        activeIndex: session.activeIndex + 1,
        deadline: Date.now() + 600000,
        nextReminder: 90,
      });
      speak("Bravo ! Mission suivante !", 1);
      return;
    }

    updateSession(sessionKey, {
      done: updatedDone,
      activeIndex: -1,
      deadline: null,
    });

    celebrate();

    if (period === "soir") {
      setChildren((previous) =>
        previous.map((item, index) => {
          if (index !== childIndex) return item;
          const nextStreak = item.streak + 1;

          if (nextStreak >= 10) {
            return { ...item, streak: 0, reward: true };
          }

          return { ...item, streak: nextStreak };
        })
      );
    }
  }

  function toggleMission(id: string) {
    setChildren((previous) =>
      previous.map((item, index) => {
        if (index !== childIndex) return item;

        const list = period === "matin" ? item.morning : item.evening;
        const updated = list.includes(id)
          ? list.filter((missionId) => missionId !== id)
          : [...list, id];

        return period === "matin"
          ? { ...item, morning: updated }
          : { ...item, evening: updated };
      })
    );
  }

  function addMission() {
    if (!newMission.trim()) return;

    const mission: Mission = {
      id: `custom-${Date.now()}`,
      name: newMission.trim(),
      period,
      custom: true,
    };

    setBank((previous) => [...previous, mission]);
    setNewMission("");
  }

  function formatTime(value: number) {
    const minutes = Math.floor(value / 60);
    const secondsLeft = value % 60;
    return `${String(minutes).padStart(2, "0")}:${String(
      secondsLeft
    ).padStart(2, "0")}`;
  }

  if (!ready) {
    return <main className="min-h-screen bg-purple-50" />;
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 text-slate-800">
      <header className="bg-white/80 backdrop-blur border-b border-purple-100 px-5 py-5">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-purple-500 tracking-widest">
              NOTRE PETITE AVENTURE
            </p>
            <h1 className="text-2xl font-black text-purple-800">
              Bouge tes fesses !
            </h1>
          </div>
          <button
            onClick={() => setPage("adult")}
            className="rounded-2xl bg-purple-100 p-3 text-purple-700"
            aria-label="Espace adulte"
          >
            <Settings />
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-5 pb-12">
        {page === "home" && (
          <section>
            <div className="text-center py-8">
              <div className="text-6xl mb-3">🌈</div>
              <h2 className="text-3xl font-black text-purple-800">
                Prêts pour l'aventure ?
              </h2>
              <p className="text-slate-500 mt-2">
                Choisis ton prénom pour découvrir tes missions !
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {children.map((item, index) => (
                <button
                  key={item.name}
                  onClick={() => openChild(index)}
                  className="bg-white rounded-3xl p-7 shadow-lg border-2 border-purple-100 hover:border-purple-400 transition text-left"
                >
                  <Avatar child={index} />
                  <h3 className="text-2xl font-black text-purple-800 text-center">
                    {item.name}
                  </h3>
                  <p className="text-slate-500 mt-1 text-center">
                    Voir mes missions
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-5 text-amber-500 font-bold">
                    <Star size={20} fill="currentColor" />
                    {item.streak} / 10 soirées réussies
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-7 bg-white rounded-3xl p-5 shadow-sm text-center">
              <Trophy className="mx-auto text-amber-400 mb-2" size={32} />
              <h3 className="font-black text-purple-800">
                Le défi des 10 soirées !
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                10 soirées réussies pour gagner le droit de demander une
                récompense à maman.
              </p>
            </div>
          </section>
        )}

        {page === "child" && (
          <section>
            <button
              onClick={() => setPage("home")}
              className="flex items-center gap-2 text-purple-700 font-bold mb-5"
            >
              <ArrowLeft size={20} /> Accueil
            </button>

            <div className="bg-white rounded-3xl p-6 shadow-lg mb-5">
              <div className="text-center">
                <Avatar child={childIndex} />
                <h2 className="text-3xl font-black text-purple-800 mt-2">
                  Bonjour {child.name} !
                </h2>
                <p className="text-slate-500 mt-1">
                  Ta page personnelle
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-6">
                <button
                  onClick={() => setPeriod("matin")}
                  className={`rounded-2xl p-4 font-bold ${
                    period === "matin"
                      ? "bg-amber-100 text-amber-800 ring-2 ring-amber-300"
                      : "bg-slate-50 text-slate-500"
                  }`}
                >
                  <Sun className="mx-auto mb-2" />
                  Le matin
                </button>
                <button
                  onClick={() => setPeriod("soir")}
                  className={`rounded-2xl p-4 font-bold ${
                    period === "soir"
                      ? "bg-indigo-100 text-indigo-800 ring-2 ring-indigo-300"
                      : "bg-slate-50 text-slate-500"
                  }`}
                >
                  <Moon className="mx-auto mb-2" />
                  Le soir
                </button>
              </div>
            </div>

            {period === "soir" && (
              <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-3xl p-5 mb-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-purple-100">
                      Ton défi des 10 soirées
                    </p>
                    <p className="text-3xl font-black mt-1">
                      {child.streak} / 10
                    </p>
                  </div>
                  <div className="text-5xl">👩</div>
                </div>
                <div className="bg-white/30 h-3 rounded-full mt-4 overflow-hidden">
                  <div
                    className="bg-amber-300 h-full rounded-full"
                    style={{ width: `${child.streak * 10}%` }}
                  />
                </div>
                <p className="text-sm mt-2 text-purple-100">
                  Encore {10 - child.streak} soirée(s) pour demander une
                  récompense à maman !
                </p>
              </div>
            )}

            {child.reward && (
              <div className="bg-amber-100 border-2 border-amber-300 rounded-3xl p-5 mb-5 text-center">
                <div className="text-5xl">🎉👩</div>
                <h3 className="font-black text-amber-900 text-xl mt-2">
                  Bravo {child.name} !
                </h3>
                <p className="text-amber-800 mt-1">
                  Tu as réussi 10 soirées ! Tu peux demander une récompense
                  à maman !
                </p>
                <button
                  onClick={() =>
                    setChildren((previous) =>
                      previous.map((item, index) =>
                        index === childIndex
                          ? { ...item, reward: false }
                          : item
                      )
                    )
                  }
                  className="mt-4 bg-amber-500 text-white font-bold rounded-xl px-5 py-3"
                >
                  J'ai demandé ma récompense !
                </button>
              </div>
            )}

            <div className="bg-white rounded-3xl p-5 shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-black text-purple-800">
                  Mes missions
                </h3>
                <span className="text-sm text-slate-400">
                  {session.done.length} / {missions.length}
                </span>
              </div>

              {missions.length === 0 ? (
                <p className="text-center text-slate-500 py-6">
                  Aucune mission pour le moment. Demande à maman d'en
                  ajouter !
                </p>
              ) : (
                <div className="space-y-3">
                  {missions.map((mission, index) => (
                    <div
                      key={mission.id}
                      className={`rounded-2xl p-4 flex items-center gap-3 ${
                        session.done.includes(mission.id)
                          ? "bg-green-50"
                          : index === session.activeIndex
                          ? "bg-purple-100 ring-2 ring-purple-300"
                          : "bg-slate-50"
                      }`}
                    >
                      {session.done.includes(mission.id) ? (
                        <CheckCircle2 className="text-green-500" />
                      ) : (
                        <Footprints className="text-purple-500" />
                      )}
                      <span className="font-bold flex-1">
                        {mission.name}
                      </span>
                      {session.done.includes(mission.id) && (
                        <span className="text-green-600 text-sm font-bold">
                          Fait !
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {session.activeIndex === -1 &&
                session.done.length < missions.length &&
                !session.expired && (
                  <button
                    onClick={startMissions}
                    disabled={missions.length === 0}
                    className="w-full mt-6 rounded-2xl bg-purple-600 text-white font-black text-lg py-4 flex items-center justify-center gap-2 disabled:opacity-40"
                  >
                    <Play fill="currentColor" /> TOP DÉPART !
                  </button>
                )}

              {session.activeIndex >= 0 &&
                currentMission &&
                !session.expired && (
                  <div className="mt-6 rounded-3xl bg-purple-50 p-5 text-center">
                    <p className="text-purple-700 font-bold">
                      Mission en cours
                    </p>
                    <h3 className="text-xl font-black text-purple-900 mt-2">
                      {currentMission.name}
                    </h3>
                    <div className="flex justify-center items-center gap-2 my-5">
                      <Clock className="text-purple-600" size={28} />
                      <span className="text-5xl font-black text-purple-800 tabular-nums">
                        {formatTime(seconds)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mb-4">
                      Tu as 10 minutes pour réussir ta mission !
                    </p>
                    <button
                      onClick={completeMission}
                      className="w-full bg-green-500 text-white font-black rounded-2xl py-4"
                    >
                      <CheckCircle2 className="inline mr-2" />
                      Mission terminée !
                    </button>
                  </div>
                )}

              {session.expired && (
                <div className="mt-6 bg-red-50 rounded-2xl p-5 text-center">
                  <Clock className="mx-auto text-red-500" size={35} />
                  <h3 className="font-black text-red-700 text-xl mt-2">
                    Le temps est écoulé !
                  </h3>
                  <p className="text-red-600 mt-1">
                    Cette mission a dépassé les 10 minutes.
                  </p>
                  <button
                    onClick={() =>
                      updateSession(sessionKey, emptySession())
                    }
                    className="mt-4 bg-purple-600 text-white rounded-xl px-5 py-3 font-bold"
                  >
                    Recommencer
                  </button>
                </div>
              )}

              {session.done.length === missions.length &&
                missions.length > 0 &&
                session.activeIndex === -1 &&
                !session.expired && (
                  <div className="mt-6 text-center bg-green-50 rounded-3xl p-6">
                    <div className="text-5xl">🏆</div>
                    <h3 className="text-2xl font-black text-green-700 mt-2">
                      Mission accomplie !
                    </h3>
                    <p className="text-green-700 mt-1">
                      Bravo {child.name}, tu as terminé toutes tes missions !
                    </p>
                    <button
                      onClick={() =>
                        updateSession(sessionKey, emptySession())
                      }
                      className="mt-4 bg-purple-600 text-white rounded-xl px-5 py-3 font-bold"
                    >
                      Refaire mes missions
                    </button>
                  </div>
                )}
            </div>
          </section>
        )}

        {page === "adult" && (
          <section>
            <button
              onClick={() => setPage("home")}
              className="flex items-center gap-2 text-purple-700 font-bold mb-5"
            >
              <ArrowLeft size={20} /> Accueil
            </button>

            <div className="text-center mb-6">
              <div className="text-5xl">👩‍👧‍👦</div>
              <h2 className="text-3xl font-black text-purple-800 mt-2">
                Espace adulte
              </h2>
              <p className="text-slate-500">
                Prépare les missions de chacun.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-5 shadow-lg mb-5">
              <h3 className="font-black text-purple-800 text-xl mb-4">
                Choisir l'enfant
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {children.map((item, index) => (
                  <button
                    key={item.name}
                    onClick={() => setChildIndex(index)}
                    className={`rounded-2xl p-4 font-bold ${
                      childIndex === index
                        ? "bg-purple-600 text-white"
                        : "bg-purple-50 text-purple-800"
                    }`}
                  >
                    <span className="block mb-1">
                      <Avatar child={index} />
                    </span>
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 shadow-lg">
              <h3 className="font-black text-purple-800 text-xl mb-4">
                Banque de missions
              </h3>

              <div className="grid grid-cols-2 gap-3 mb-5">
                <button
                  onClick={() => setPeriod("matin")}
                  className={`rounded-2xl p-3 font-bold ${
                    period === "matin"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-50 text-slate-500"
                  }`}
                >
                  <Sun className="inline mr-2" size={18} />
                  Matin
                </button>
                <button
                  onClick={() => setPeriod("soir")}
                  className={`rounded-2xl p-3 font-bold ${
                    period === "soir"
                      ? "bg-indigo-100 text-indigo-800"
                      : "bg-slate-50 text-slate-500"
                  }`}
                >
                  <Moon className="inline mr-2" size={18} />
                  Soir
                </button>
              </div>

              <p className="text-sm text-slate-500 mb-3">
                Coche les missions à attribuer à {child.name}.
              </p>

              <div className="space-y-2">
                {bank
                  .filter((mission) => mission.period === period)
                  .map((mission) => (
                    <label
                      key={mission.id}
                      className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(mission.id)}
                        onChange={() => toggleMission(mission.id)}
                        className="w-5 h-5 accent-purple-600"
                      />
                      <span className="font-medium flex-1">
                        {mission.name}
                      </span>
                      {mission.custom && (
                        <span className="text-xs text-purple-500">
                          Personnelle
                        </span>
                      )}
                    </label>
                  ))}
              </div>

              <div className="border-t border-purple-100 mt-6 pt-5">
                <h4 className="font-black text-purple-800 mb-3">
                  Créer une nouvelle mission
                </h4>
                <div className="flex gap-2">
                  <input
                    value={newMission}
                    onChange={(event) => setNewMission(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") addMission();
                    }}
                    placeholder="Ex : Arroser les plantes"
                    className="min-w-0 flex-1 border border-purple-200 rounded-xl px-3 py-3 outline-none focus:ring-2 focus:ring-purple-300"
                  />
                  <button
                    onClick={addMission}
                    className="bg-purple-600 text-white rounded-xl px-4"
                    aria-label="Ajouter la mission"
                  >
                    <Plus />
                  </button>
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  La mission sera ajoutée à la banque de la période choisie.
                  Tu pourras ensuite la cocher pour {child.name}.
                </p>
              </div>
            </div>

            <div className="mt-5 bg-purple-100 rounded-2xl p-4 text-sm text-purple-800">
              <Heart className="inline mr-2" size={18} />
              Les missions choisies sont enregistrées automatiquement.
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
