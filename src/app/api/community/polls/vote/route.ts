import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { RATE_LIMITS } from "@/lib/security/config";

const VoteSchema = z.object({
  pollId: z.string().uuid(),
  optionId: z.string().uuid(),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(supabase, {
      key: `vote:${user.id}:${getClientIp(request)}`,
      ...RATE_LIMITS.REACT_VOTE,
    });
    if (rateLimited) return rateLimited;

    const body = await request.json();
    const parsed = VoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid vote request" }, { status: 400 });
    }

    const { pollId, optionId } = parsed.data;
    const admin = createAdminClient();

    // 1. Validate poll exists, is open, and not expired
    const { data: poll } = await admin
      .from("polls")
      .select("id, allow_multiple, allow_vote_change, is_closed, expires_at")
      .eq("id", pollId)
      .single();

    if (!poll) {
      return NextResponse.json({ error: "Poll not found" }, { status: 404 });
    }
    if (poll.is_closed || (poll.expires_at && new Date(poll.expires_at) <= new Date())) {
      return NextResponse.json({ error: "This poll is closed or expired." }, { status: 400 });
    }

    // 2. Validate option belongs to this poll
    const { data: option } = await admin
      .from("poll_options")
      .select("id, poll_id")
      .eq("id", optionId)
      .eq("poll_id", pollId)
      .single();

    if (!option) {
      return NextResponse.json({ error: "Invalid poll option" }, { status: 400 });
    }

    // 3. Check existing votes
    const { data: existingVotes } = await admin
      .from("poll_votes")
      .select("id, option_id")
      .eq("poll_id", pollId)
      .eq("user_id", user.id);

    const alreadyVotedThisOption = existingVotes?.some((v) => v.option_id === optionId);

    if (alreadyVotedThisOption) {
      return NextResponse.json({ ok: true, message: "Vote already recorded" });
    }

    if (!poll.allow_multiple && existingVotes && existingVotes.length > 0) {
      if (!poll.allow_vote_change) {
        return NextResponse.json(
          { error: "Vote changes are not permitted on this poll." },
          { status: 400 }
        );
      }
      // Remove previous vote(s)
      await admin
        .from("poll_votes")
        .delete()
        .eq("poll_id", pollId)
        .eq("user_id", user.id);
    }

    // 4. Insert new vote
    const { error: voteError } = await admin.from("poll_votes").insert({
      poll_id: pollId,
      option_id: optionId,
      user_id: user.id,
    });

    if (voteError) {
      return NextResponse.json({ error: voteError.message }, { status: 400 });
    }

    // 5. Recompute option counts accurately
    const { data: allOptions } = await admin
      .from("poll_options")
      .select("id")
      .eq("poll_id", pollId);

    if (allOptions) {
      for (const opt of allOptions) {
        const { count } = await admin
          .from("poll_votes")
          .select("*", { count: "exact", head: true })
          .eq("option_id", opt.id);
        await admin
          .from("poll_options")
          .update({ votes_count: count ?? 0 })
          .eq("id", opt.id);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
