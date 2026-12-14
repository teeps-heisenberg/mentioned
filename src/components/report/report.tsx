"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { z } from "zod";
import { Unchecked, You } from "@/components/marks";
import { track, trackWait } from "@/lib/analytics";
import { postJson } from "@/lib/api-client";
import { brandVariants } from "@/lib/brand";
import {
  MODEL_LABEL,
  SEARCHES_WEB,
  type Access,
  type AnswerView,
  type ReportView,
} from "@/lib/report-view";
import { teaserFacts } from "@/lib/teasers";
import type { Product } from "@/lib/entitlement-rules";
import { listNames, longDate, numberWord } from "@/lib/words";
import { Exchange } from "./answer";
import { Compared } from "./compared";
import { DescribeForm, type Description } from "./describe-form";
import { FixList } from "./fix-list";
import { Leaderboard } from "./leaderboard";
import { NamedList } from "./named-list";
import { Paywall } from "./paywall";
import { PrivateLink } from "./private-link";
import { ShareButton } from "./share-button";
import { PaymentLate, Tracker, TrackerOffer } from "./tracker";
import { usePurchase, type Returned } from "./use-purchase";
import { useLiveReport } from "./use-live-report";

/** The one report page: being made, finished, or stopped with a way forward. */
export function Report({
  initial,
  access: initialAccess,
  returned,
  product,
}: {
  initial: ReportView;
  access: Access;
  returned: Returned;
  product: Product;
}) {
  const { view, lost, reconnect, restarted, continued, checking } = useLiveReport(initial);
  const { profile, questions, score, status } = view;
  // The news is at the top now, and the paywall they were looking at is gone.
  const onPaid = useCallback(() => {
    continued("questions");
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [continued]);
  const { access, step, leave } = usePurchase(
    view.publicId,
    initialAccess,
    returned,
    product,
    onPaid,
  );
  function onCheckStarted() {
    checking();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  const name = profile?.name ?? view.subject;
  const you = useMemo(
    () => ({ names: brandVariants(name, view.domain), domain: view.domain }),
    [name, view.domain],
  );

  const ready = profile !== null;
  const answered = questions.some(({ answers }) => answers.some((answer) => answer.status === "ok"));
  useEffect(() => {
    if (ready) trackWait("profile_shown");
  }, [ready]);
  useEffect(() => {
    if (answered) trackWait("first_result_seen");
  }, [answered]);

  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (status !== "done" || !score || seen.current === view.startedAt) return;
    seen.current = view.startedAt;
    if (view.full) track("full_report_viewed", {});
    track("score_viewed", { mentioned: score.mentionedCount, answered: score.answeredCount });
  }, [status, score, view.startedAt, view.full]);

  async function restart(description: Description | null): Promise<string | null> {
    const result = await postJson(
      `/api/audits/${view.publicId}/restart`,
      { description },
      z.object({ publicId: z.string() }),
    );
    if (!result.ok) return result.message;
    if (description && profile) track("profile_corrected", {});
    if (view.full) continued("running");
    else restarted(description !== null);
    return null;
  }

  const unchecked = questions.some(({ answers }) => answers.some((one) => one.status === "error"));
  const named = score ? (
    <section className="bg-paper-sunk" aria-labelledby="named-title">
      <div className="page grid gap-x-12 gap-y-16 py-24 lg:grid-cols-12 lg:py-32">
        <div className="lg:col-span-8">
          <h2 id="named-title" className="text-title font-extrabold">
            {view.full ? "Who they named" : "Who ChatGPT named"}
          </h2>
          {view.full ? (
            <Leaderboard score={score} you={name} models={ASSISTANTS} />
          ) : (
            <NamedList score={score} you={name} />
          )}
        </div>
        <Looked sources={score.topSources} full={view.full} />
      </div>
    </section>
  ) : null;

  return (
    <main>
      <section className="page pt-8 pb-14 lg:pt-10">
        <h1 className="min-h-[2.08em] max-w-[13em] text-display font-extrabold [overflow-wrap:anywhere]">
          <Headline view={view} />
        </h1>
        <div className="mt-6 max-w-[40em] text-lead" aria-live="polite">
          <Progress view={view} />
        </div>
        {lost ? <Lost onRetry={reconnect} /> : null}
        {status === "failed" ? (
          <Failed view={view} restart={restart} />
        ) : profile ? (
          <Business key={view.startedAt} view={view} restart={restart} />
        ) : null}
        {view.full && score ? <PerAssistant score={score} /> : null}
        {view.full && status === "done" && view.canRetry && unchecked ? (
          <Again label="Ask again what failed" restart={restart} />
        ) : null}
        {status === "done" ? (
          <ShareButton title={`${name} in ChatGPT's answers`} full={view.full} />
        ) : null}
        {view.full && access.key ? (
          <PrivateLink publicId={view.publicId} linkKey={access.key} />
        ) : null}
        {access.subscription === "past_due" ? <PaymentLate publicId={view.publicId} /> : null}
      </section>

      {view.tracker ? (
        <Tracker
          publicId={view.publicId}
          tracker={view.tracker}
          running={status !== "done"}
          canManage={access.subscription !== null}
          ending={access.ending}
          justPaid={step === "paid"}
          onStarted={onCheckStarted}
        />
      ) : null}

      {status === "done" && score && !view.isSample && !access.report ? (
        <Paywall
          publicId={view.publicId}
          facts={teaserFacts(score, questions.flatMap(({ answers }) => answers), view.domain)}
          step={step}
          withTracker={access.subscription === null}
          onLeave={leave}
        />
      ) : null}

      {view.full && status === "done" && score ? (
        <section className="page py-14 lg:py-20" aria-labelledby="fix-title">
          <h2 id="fix-title" className="text-title font-extrabold">
            What to fix first
          </h2>
          {view.fixes ? (
            <FixList
              fixes={view.fixes}
              questions={questions}
              leftOut={score.answeredCount - score.mentionedCount}
            />
          ) : (
            <>
              <p className="mt-6 max-w-[40em]">
                We could not write this list just now. Every answer below is saved.
              </p>
              {view.canRetry ? <Again label="Write the list" restart={restart} /> : null}
            </>
          )}
        </section>
      ) : null}

      {view.full && status === "done" && !access.tracker && access.subscription === null ? (
        <TrackerOffer publicId={view.publicId} step={step} onLeave={leave} />
      ) : null}

      {view.full ? named : null}

      {view.full && questions.length > 0 ? (
        <section className="page py-10 lg:py-14" aria-label="The questions and answers">
          {questions.map((question) => (
            <Compared key={question.id} question={question} you={you} />
          ))}
        </section>
      ) : questions.length > 0 && status !== "failed" ? (
        <section className="page py-10 lg:py-14" aria-label="The questions and answers">
          {questions.flatMap((question) =>
            question.answers.map((answer) => (
              <Exchange
                key={`${question.id}${answer.model}`}
                question={question.text}
                answer={answer}
                you={you}
              />
            )),
          )}
        </section>
      ) : null}

      {view.full ? null : named}

      {status === "done" ? <Method view={view} /> : null}
    </main>
  );
}

function Headline({ view }: { view: ReportView }): ReactNode {
  const { score, status, subject, problem } = view;
  if (status === "reading" && view.described) return "Reading what you wrote";
  if (status === "reading") {
    return (
      <>
        Reading <You>{view.domain ?? subject}</You>
      </>
    );
  }
  if (status === "questions" && view.recheck) return "Asking the same 20 questions again";
  if (status === "questions") {
    return view.full
      ? "Payment confirmed. Writing 15 more questions"
      : "Writing the questions a buyer would ask";
  }
  if (status === "running" && view.full) {
    const answers = view.questions.flatMap((question) => question.answers);
    const pending = ASSISTANTS.filter((assistant) =>
      answers.some(({ model, status }) => model === assistant && status === "pending"),
    );
    return pending.length > 0
      ? `Asking ${listNames(pending.map((model) => MODEL_LABEL[model]), 3)}`
      : "Writing what to fix first";
  }
  if (status === "running") {
    return `Asking ChatGPT ${numberWord(view.questions.length)} questions`;
  }
  if (status === "failed" || !score) {
    return problem?.code === "site_unreachable" || problem?.code === "blocked_address"
      ? `We could not read ${view.domain ?? subject}`
      : "This report did not finish";
  }
  const { mentionedCount, answeredCount } = score;
  if (view.full) {
    return mentionedCount === 0 ? (
      `Not mentioned in any of ${answeredCount} answers`
    ) : (
      <>
        Mentioned in{" "}
        <You>
          {mentionedCount} of {answeredCount} answers
        </You>
      </>
    );
  }
  if (mentionedCount === 0) {
    return answeredCount === 1
      ? "ChatGPT did not mention you"
      : `ChatGPT did not mention you in any of ${answeredCount} answers`;
  }
  return (
    <>
      ChatGPT mentioned you in{" "}
      <You>
        {mentionedCount} of {answeredCount} answers
      </You>
    </>
  );
}

function Progress({ view }: { view: ReportView }): ReactNode {
  const answers = view.questions.flatMap((question) => question.answers);
  if (view.status === "reading") {
    return view.described
      ? "We use your words to decide what a buyer would ask."
      : "We read the home page to work out what you sell.";
  }
  if (view.status === "questions") {
    return view.recheck
      ? "You can leave this page. It goes on without you."
      : "None of them will include your name.";
  }
  if (view.status === "failed") return view.problem?.message;

  const settled = answers.filter(({ status }) => status !== "pending").length;
  const mentions = answers.filter(({ mentioned }) => mentioned).length;
  if (view.status === "running") {
    if (settled === 0) return "Each answer takes a few seconds, because it searches the web first.";
    const soFar = mentions === 0 ? "You are not in any so far." : `You are in ${mentions} so far.`;
    return `${settled} of ${answers.length} answers ${settled === 1 ? "is" : "are"} in. ${soFar}`;
  }
  const failed = answers.filter(({ status }) => status === "error").length;
  const thing = view.full ? "answer" : "question";
  const others = view.score?.competitorShare.map(({ name }) => name) ?? [];
  return [
    others.length > 0
      ? `${view.full ? "They" : "It"} named ${listNames(others, 3)}${mentions > 0 ? " too" : " instead"}.`
      : "",
    failed === 1 ? `One ${thing} could not be checked, so it is not counted.` : "",
    failed > 1 ? `${failed} ${thing}s could not be checked, so they are not counted.` : "",
  ].join(" ");
}

const ASSISTANTS: AnswerView["model"][] = ["chatgpt", "claude", "gemini"];

/** The same count for each assistant on its own. */
function PerAssistant({ score }: { score: NonNullable<ReportView["score"]> }) {
  return (
    <dl className="mt-8 mb-4 max-w-[28em] border-b border-line">
      {ASSISTANTS.map((model) => {
        const count = score.perModel[model];
        return (
          <div key={model} className="flex justify-between gap-6 border-t border-line py-3">
            <dt>{MODEL_LABEL[model]}</dt>
            <dd className="font-bold tabular-nums">
              {count?.answered ? (
                `${count.mentioned} of ${count.answered}`
              ) : (
                <Unchecked>Could not check</Unchecked>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

type Restart = (description: Description | null) => Promise<string | null>;

/** What we think the business is, and the way to put it right. */
function Business({ view, restart }: { view: ReportView; restart: Restart }) {
  const [fixing, setFixing] = useState(false);
  const { profile } = view;
  if (!profile) return null;
  const description = `${profile.what} for ${profile.who}${
    profile.location ? ` in ${profile.location}` : ""
  }`;
  return (
    <div className="mt-4">
      <p className="max-w-[40em]">
        We think {profile.name} is {description}.
      </p>
      {view.canDescribe ? (
        <button
          type="button"
          className="link min-h-11 font-semibold"
          aria-expanded={fixing}
          onClick={() => setFixing(!fixing)}
        >
          {fixing ? "Leave it as it is" : "Not right? Fix it"}
        </button>
      ) : null}
      {fixing ? (
        <div className="mt-6">
          <p className="mb-6 max-w-[40em] text-quiet">
            We will write new questions and start again. You can do this once.
          </p>
          <DescribeForm
            initial={{
              name: profile.name,
              description: description.charAt(0).toUpperCase() + description.slice(1),
            }}
            action="Ask again"
            onSubmit={restart}
          />
        </div>
      ) : null}
    </div>
  );
}

function Failed({ view, restart }: { view: ReportView; restart: Restart }) {
  const siteFailed = ["site_unreachable", "blocked_address"].includes(view.problem?.code ?? "");

  if (siteFailed && view.canDescribe) {
    return (
      <div className="mt-10">
        <DescribeForm action="Ask ChatGPT" onSubmit={restart} />
      </div>
    );
  }
  if (!view.canRetry) {
    return (
      <Link href="/" className="button mt-8">
        Check a website
      </Link>
    );
  }
  return <Again label="Try again" restart={restart} />;
}

function Again({ label, restart }: { label: string; restart: Restart }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <div className="mt-8">
      <button
        type="button"
        className="button"
        disabled={pending}
        aria-busy={pending}
        onClick={async () => {
          setPending(true);
          setProblem(await restart(null));
          setPending(false);
        }}
      >
        {pending ? "Starting" : label}
      </button>
      <p role="alert" className="min-h-8 pt-2 text-small font-semibold text-instead">
        {problem}
      </p>
    </div>
  );
}

function Lost({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="mt-6">
      <p className="max-w-[40em]">
        We lost the connection. Answers that already arrived are saved.
      </p>
      <button type="button" className="button mt-4" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

function Looked({
  sources,
  full,
}: {
  sources: NonNullable<ReportView["score"]>["topSources"];
  full: boolean;
}) {
  if (sources.length === 0) return null;
  return (
    <div className="lg:col-span-4">
      <h2 className="text-lead font-bold">{full ? "Where they looked" : "Where it looked"}</h2>
      <ul className="mt-4">
        {sources.slice(0, 8).map(({ domain, answers }) => (
          <li key={domain} className="flex justify-between gap-4 border-t border-line py-3">
            <span className="min-w-0 [overflow-wrap:anywhere]">{domain}</span>
            <span className="shrink-0 text-quiet">
              {answers} {answers === 1 ? "answer" : "answers"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** How the numbers were made. On every report, because they mean nothing without it. */
function Method({ view }: { view: ReportView }) {
  const answers = view.questions.flatMap((question) => question.answers);
  const models = new Map(answers.map(({ model, modelId }) => [model, modelId]));
  const list = [...models].map(([model, id]) => `${MODEL_LABEL[model]} (${id})`).join(", ");
  const label = (names: AnswerView["model"][]) => names.map((model) => MODEL_LABEL[model]);
  const searched = label([...models.keys()].filter((model) => SEARCHES_WEB[model]));
  const fromMemory = label([...models.keys()].filter((model) => !SEARCHES_WEB[model]));
  return (
    <section className="page py-12" aria-label="How this was checked">
      <p className="max-w-[70em] font-mono text-data text-quiet">
        Asked {list} on {longDate(view.startedAt)}, {view.full ? "each through its" : "through its"}{" "}
        API. {listNames(searched, 3)} could search the web.{" "}
        {fromMemory.length > 0
          ? `${listNames(fromMemory, 3)} could not, so it answered from what it already knew. `
          : ""}
        {view.questions.length} questions, each asked once{view.full ? " per assistant" : ""}.{" "}
        {view.full && !view.recheck ? "The first five ChatGPT answers come from the free report. " : ""}
        Answers change from day to day.
      </p>
      <Link href="/" className="link mt-6 inline-flex min-h-11 items-center font-semibold">
        Check another website
      </Link>
    </section>
  );
}
