import Link from "next/link";
import { WalletConnect } from "@/components/WalletConnect";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-12">
      <div className="max-w-5xl mx-auto text-center space-y-12">
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-1000">
          <div className="inline-block">
            <h1 className="text-7xl md:text-8xl font-extrabold gradient-text tracking-tight">
              LuminaDiary
            </h1>
          </div>
          <p className="text-3xl md:text-4xl font-semibold text-foreground/90">
            Your Private Diary, Fully Encrypted
          </p>
          <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            A privacy-preserving encrypted diary platform where your sensitive data 
            (mood scores, activities, habits) are fully encrypted using FHEVM. 
            All analysis happens in encrypted state, protecting your privacy.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-300">
          <Link
            href="/dashboard"
            className="group px-8 py-4 rounded-xl bg-gradient-to-r from-primary to-secondary text-primary-foreground font-semibold text-lg shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
          >
            Get Started
            <span className="inline-block ml-2 group-hover:translate-x-1 transition-transform">→</span>
          </Link>
          <div className="px-8 py-4">
            <WalletConnect />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-500">
          <div className="group p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm card-hover">
            <div className="text-4xl mb-4">🔒</div>
            <h3 className="text-xl font-bold mb-3 text-foreground">Encrypted Storage</h3>
            <p className="text-muted-foreground leading-relaxed">
              All sensitive data is encrypted using FHEVM. Your mood scores, activities, 
              and habits are fully protected.
            </p>
          </div>
          <div className="group p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm card-hover">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="text-xl font-bold mb-3 text-foreground">Encrypted Analysis</h3>
            <p className="text-muted-foreground leading-relaxed">
              System performs mood analysis, habit tracking, and statistics in encrypted 
              state without exposing your data.
            </p>
          </div>
          <div className="group p-8 rounded-2xl border-2 bg-card/50 backdrop-blur-sm card-hover">
            <div className="text-4xl mb-4">🌐</div>
            <h3 className="text-xl font-bold mb-3 text-foreground">Decentralized</h3>
            <p className="text-muted-foreground leading-relaxed">
              Your diary content is stored on IPFS, metadata on blockchain. 
              You have complete control over your data.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

