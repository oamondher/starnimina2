"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Download, Star, Telescope, Bell, MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";
import StarField from "@/components/StarField";
import Footer from "@/components/Footer";

export default function MobilePage() {
  const features = [
    { icon: Telescope, title: "AR Star Finder", desc: "Point your phone at the sky and see your named star highlighted in real time using augmented reality technology." },
    { icon: MapPin, title: "Precise Location", desc: "The app calculates the exact position of your star at any given time, from anywhere on Earth." },
    { icon: Bell, title: "Rise Notifications", desc: "Get a push notification the moment your star rises above the horizon each evening." },
    { icon: Star, title: "Star Registry", desc: "View all your registered stars and their certificates directly in the app." },
  ];

  return (
    <div className="relative min-h-screen">
      <StarField />
      <Navbar />
      <div className="relative z-10 max-w-5xl mx-auto px-4 pt-28 pb-20">
        <div className="text-center mb-16">
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="font-playfair text-5xl font-bold mb-6">
            The <span className="text-yellow-400">StarNomina App</span>
          </motion.h1>
          <p className="text-gray-300 text-xl max-w-2xl mx-auto">
            Find your named star instantly using augmented reality. Available free on iOS and Android.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-16 items-center mb-20">
          <div>
            <div className="space-y-6">
              {features.map((f, i) => (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex gap-4 items-start"
                >
                  <div className="w-12 h-12 bg-yellow-400/10 rounded-xl flex items-center justify-center shrink-0">
                    <f.icon className="w-6 h-6 text-yellow-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-1">{f.title}</h3>
                    <p className="text-gray-400 text-sm">{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
            <div className="flex gap-4 mt-10">
              <a
                href="#"
                className="flex items-center gap-3 bg-white text-black rounded-2xl px-6 py-3 hover:bg-gray-100 transition-colors"
              >
                <span className="text-2xl">📱</span>
                <div>
                  <div className="text-xs text-gray-600">Download on the</div>
                  <div className="font-bold text-sm">App Store</div>
                </div>
              </a>
              <a
                href="#"
                className="flex items-center gap-3 bg-white text-black rounded-2xl px-6 py-3 hover:bg-gray-100 transition-colors"
              >
                <span className="text-2xl">🤖</span>
                <div>
                  <div className="text-xs text-gray-600">Get it on</div>
                  <div className="font-bold text-sm">Google Play</div>
                </div>
              </a>
            </div>
          </div>
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex justify-center"
          >
            <div className="relative">
              <div className="w-72 h-[580px] bg-gradient-to-b from-[#0d0d2b] to-[#1a1a4a] rounded-[42px] border-4 border-white/10 overflow-hidden shadow-2xl">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-b-2xl z-10" />
                <div className="h-full flex flex-col">
                  {/* Status bar */}
                  <div className="flex justify-between px-6 pt-8 pb-2 text-xs text-gray-400">
                    <span>9:41</span><span>●●●</span>
                  </div>
                  {/* Sky view simulation */}
                  <div className="flex-1 relative mx-4 rounded-2xl bg-[#04040e] overflow-hidden border border-white/10">
                    {/* Stars */}
                    {Array.from({ length: 20 }).map((_, i) => (
                      <div
                        key={i}
                        className="absolute w-1 h-1 bg-white rounded-full opacity-60"
                        style={{ top: `${Math.random() * 100}%`, left: `${Math.random() * 100}%` }}
                      />
                    ))}
                    {/* Target star */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                      <div className="w-16 h-16 rounded-full border-2 border-yellow-400 flex items-center justify-center animate-pulse">
                        <div className="w-3 h-3 bg-yellow-400 rounded-full" />
                      </div>
                      <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap text-yellow-400 text-xs font-bold bg-black/80 px-2 py-1 rounded">
                        ✨ Maria & Carlos
                      </div>
                    </div>
                    {/* Grid overlay */}
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_30%,rgba(0,0,50,0.4)_100%)]" />
                    <div className="absolute bottom-3 left-3 text-xs text-green-400">AR Mode Active</div>
                    <div className="absolute top-3 right-3 text-xs text-gray-500">Auriga</div>
                  </div>
                  {/* Bottom info */}
                  <div className="p-4 text-center">
                    <div className="text-white font-bold">Maria & Carlos</div>
                    <div className="text-yellow-400 text-xs font-mono">SR-2026-A3B7KX</div>
                    <div className="text-gray-500 text-xs mt-1">Magnitude 4.2 · 48 ly away</div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="text-center">
          <h2 className="font-playfair text-3xl font-bold mb-4">How to Use the App</h2>
          <div className="grid md:grid-cols-3 gap-6 mt-8">
            {[
              { step: "1", title: "Buy a Star", desc: "Complete your order on StarNomina.com and receive your registration code by email." },
              { step: "2", title: "Enter Your Code", desc: "Open the app and enter the registration code from your certificate." },
              { step: "3", title: "Point at the Sky", desc: "Enable AR mode, point your phone at the sky, and find your star in seconds!" },
            ].map((s) => (
              <div key={s.step} className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <div className="w-10 h-10 bg-yellow-400/20 rounded-full flex items-center justify-center text-yellow-400 font-bold mb-4 mx-auto">
                  {s.step}
                </div>
                <h3 className="font-semibold mb-2">{s.title}</h3>
                <p className="text-gray-400 text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center mt-16 bg-gradient-to-r from-indigo-900/50 to-purple-900/50 rounded-3xl p-12 border border-white/10">
          <Download className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
          <h2 className="font-playfair text-3xl font-bold mb-4">Download StarNomina Free</h2>
          <p className="text-gray-400 mb-8">Available on iOS and Android. Free to download — you just need your registration code.</p>
          <div className="flex gap-4 justify-center">
            <Link href="/#packages" className="bg-gradient-to-r from-yellow-400 to-amber-400 text-black font-bold px-8 py-3 rounded-full hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-all">
              Name a Star First →
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
