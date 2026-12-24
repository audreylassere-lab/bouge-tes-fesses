
"use client";

import { useEffect, useState } from "react";
import {
  Star,
  Trophy,
  Rocket,
  CheckCircle2,
  Footprints,
  Clock,
  AlarmClock,
} from "lucide-react";

const initialChildren = [
  {
    name: "Louise",
    emoji: "🧭",
    tasks: [
      "Se laver les dents",
      "Mettre son pyjama",
      "Ranger sa chambre",
      "Faire son lit",
      "Mettre le linge au sale",
    ],
  },
  {
    name: "Clément",
    emoji: "🚀",
    tasks: [
      "Se laver les dents",
      "Ranger ses jouets",
      "Mettre son pyjama",
      "Faire son lit",
      "Préparer ses vêtements",
    ],
  },
];

type Child = {
  name: string;
  emoji: string;
  tasks: string[];
  done: number[];
  failed: boolean;
};

export default function Home() {
  const [children, setChildren] = useState<Child[]>(
    initialChildren.map((child) => ({
      ...child,
      done: [],
      failed: false,
    }))
  );

  const [active, setActive] = useState<string | null>(null);
  const [currentTask, setCurrentTask] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [alarmPlayed, setAlarmPlayed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  useEffect(() => {
    if (startTime === null) return;

    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(timer);
  }, [startTime]);

  const selected = children.find(
    (child) => child.name === active
  );

  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;
  const timeUp = elapsed >= 600;

  useEffect(() => {
    if (!timeUp || alarmPlayed) return;

    setAlarmPlayed(true);

    if (soundEnabled && typeof window !== "undefined") {
      const audio = new AudioContext();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();

      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.frequency.value = 880;
      gain.gain.value = 0.3;

      oscillator.start();
      oscillator.stop(audio.currentTime + 1);
    }
  }, [timeUp, alarmPlayed, soundEnabled]);

  function startMission(childName: string) {
    setActive(childName);
    setCurrentTask(0);
    setElapsed(0);
    setAlarmPlayed(false);
    setStartTime(Date.now());
    setSoundEnabled(true);
  }

  function validateTask(childName: string, index: number) {
    const child = children.find((item) => item.name === childName);
    if (!child || child.done.includes(index)) return;

    const failed = timeUp;

    setChildren((previous) =>
      previous.map((item) =>
        item.name === childName
          ? {
              ...item,
              done: [...item.done, index],
              failed: item.failed || failed,
            }
          : item
      )
    );

    if (index + 1 < child.tasks.length) {
      setCurrentTask(index + 1);
      setElapsed(0);
      setAlarmPlayed(false);
      setStartTime(Date.now());
    } else {
      setStartTime(null);
      setElapsed(0);
    }
  }

  function closeMission() {
    setActive(null);
    setStartTime(null);
    setElapsed(0);
  }

  return (
    <main className="min-h-screen p-5 md:p-10">
      <header className="max-w-5xl mx-auto text-center mb-10">
        <div className="text-5xl mb-3">🗺️ ⭐ 🏕️</div>

        <h1 className="text-4xl md:text-6xl font-black">
          Bouge tes fesses !
        </h1>

        <p className="mt-3 text-lg">
          Deux aventuriers, deux missions, une grande aventure !
        </p>

        <div className="mt-5 inline-block rounded-full bg-amber-200 px-5 py-2 font-bold">
          🏆 Le camp des aventuriers
        </div>
      </header>

      <section className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        {children.map((child) => {
          const progress = Math.round(
            (child.done.length / child.tasks.length) * 100
          );

          return (
            <article key={child.name} className="adventure-card">
              <div className="text-center">
                <div className="text-6xl mb-3">{child.emoji}</div>

                <h2 className="text-3xl font-black">
                  {child.name}
                </h2>

                <p className="mt-1 text-sm">
                  Aventurier en mission
                </p>
              </div>

              <div className="mt-6 flex justify-between font-bold">
                <span>Progression</span>
                <span>{progress}%</span>
              </div>

              <div className="progress-track mt-2">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="text-center mt-3 font-bold">
                {child.done.length} / {child.tasks.length} missions terminées
              </p>

              <button
                className="adventure-button w-full mt-5"
                onClick={() => startMission(child.name)}
              >
                <Rocket className="inline mr-2" size={18} />
                Voir mes missions
              </button>

              {child.failed && (
                <p className="mt-3 text-center font-bold text-red-600">
                  ⏰ Soirée ratée
                </p>
              )}

              {child.done.length === child.tasks.length && (
                <div className="mt-4 text-center font-bold text-green-700">
                  🏆 Mission accomplie !
                  {!child.failed && " Bravo !"}
                </div>
              )}
            </article>
          );
        })}
      </section>

      {selected && (
        <section className="max-w-3xl mx-auto mt-8 adventure-card">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-2xl font-black">
              {selected.emoji} Mission de {selected.name}
            </h2>

            <button
              className="adventure-button"
              onClick={closeMission}
            >
              Fermer
            </button>
          </div>

          <div className="text-center my-6 p-5 rounded-2xl bg-amber-100">
            <Clock className="inline mb-2" size={28} />

            <p className="text-4xl font-black">
              {minutes}:{String(seconds).padStart(2, "0")}
            </p>

            <p className="font-bold mt-2">
              {timeUp ? (
                <span className="text-red-700">
                  <AlarmClock className="inline mr-1" />
                  Temps dépassé !
                </span>
              ) : (
                "⏳ Objectif : 10 minutes"
              )}
            </p>

            <p className="text-sm mt-2">
              Mission {currentTask + 1} sur {selected.tasks.length}
            </p>
          </div>

          <div className="space-y-3">
            {selected.tasks.map((task, index) => {
              const done = selected.done.includes(index);
              const current = index === currentTask;

              return (
                <button
                  key={task}
                  disabled={done || !current}
                  onClick={() => validateTask(selected.name, index)}
                  className="w-full text-left p-4 rounded-xl border-2 flex items-center gap-3 disabled:opacity-60"
                  style={{
                    background: done
                      ? "#E2E9D9"
                      : current
                      ? "#FFF0C9"
                      : "#FBF8F0",
                    borderColor: current ? "#B28C42" : "#D9C9AA",
                  }}
                >
                  {done ? (
                    <CheckCircle2 color="#71856A" />
                  ) : (
                    <Footprints color="#B28C42" />
                  )}

                  <span className={done ? "line-through" : "font-bold"}>
                    {task}
                  </span>

                  {done && (
                    <Star className="ml-auto" color="#D6A52F" />
                  )}

                  {current && !done && (
                    <span className="ml-auto text-sm font-bold">
                      En cours
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selected.done.length === selected.tasks.length && (
            <div className="mt-6 text-center text-xl font-black">
              {selected.failed
                ? "Tu as terminé, bravo pour tes efforts !"
                : "🎉 Bravo ! Toutes les missions sont terminées !"}
            </div>
          )}
        </section>
      )}

      <footer className="text-center mt-12 pb-8">
        <Trophy className="inline mb-2" color="#B28C42" size={30} />

        <p className="font-bold">
          Chaque petite mission mérite une grande victoire !
        </p>
      </footer>
    </main>
  );
}
