import Image from "next/image";
import Link from "next/link";
// import { SimulatedBadge } from "@/components/ui/SimulatedBadge";

export function PublicFooter() {
  return (
    <footer className="border-t border-charcoal/15 bg-near-black text-warm-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Image
                src="/logo.png"
                alt="TOMATO"
                width={32}
                height={32}
                className="h-8 w-8 rounded-md object-contain"
              />
              <span className="text-lg font-bold tracking-tight text-warm-white">
                TOMATO<span className="text-tomato">.</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-warm-white/75">
              A structured freelance marketplace built around atomic proposal
              acceptance, dependency-enforced milestones, and versioned
              deliverable reviews.
            </p>
            {/* <div className="mt-4">
              <SimulatedBadge label="Academic Demo — Simulated Payments Only" />
            </div> */}
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7"
          >
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-warm-white/60 uppercase">
                Platform
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-warm-white/85">
                <li>
                  <a href="#categories" className="hover:text-tomato">
                    Categories
                  </a>
                </li>
                <li>
                  <a href="#featured-projects" className="hover:text-tomato">
                    Sample Projects
                  </a>
                </li>
                <li>
                  <a href="#workflow" className="hover:text-tomato">
                    Milestone Engine
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-warm-white/60 uppercase">
                Experiences
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-warm-white/85">
                <li>
                  <a href="#roles" className="hover:text-tomato">
                    For Clients
                  </a>
                </li>
                <li>
                  <a href="#roles" className="hover:text-tomato">
                    For Freelancers
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-warm-white/60 uppercase">
                Trust & Scope
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-warm-white/85">
                <li>Server-Enforced Rules</li>
                <li>Versioned Deliverables</li>
                {/* <li>Simulated Ledger</li> */}
                <li>Ledger</li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-warm-white/15 pt-6 text-xs text-warm-white/60 sm:flex-row sm:items-center">
          <p>
            TOMATO Marketplace — Milestone & Deliverable Management Platform.
          </p>
          <p>
            {/* No real financial transactions, payment gateways, or escrow are
            implemented. */}
            All the Rights Reserved 2026 © TheFifthLab 
          </p>
        </div>
      </div>
    </footer>
  );
}
