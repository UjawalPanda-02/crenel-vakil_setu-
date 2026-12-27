// Proposed wire types only. Client Files, object URLs and local session IDs never become API records.
import type { Details, Item, Mark } from "../features/workspace/model";
import type {
  Authority,
  Draft,
  Fact,
  Issue,
  Outcome,
  Revision,
} from "../features/preparation/model";

type Id = string;
type Role = "viewer" | "editor" | "reviewer";
type Page<T> = { items: T[]; next: string | null };
type RecordMeta = { id: Id; revision: number; updatedAt: string; actorId: Id };
type Row<T> = RecordMeta & T;
type Endpoint<Input, Output, Permission extends string> = {
  input: Input;
  response: Output;
  permission: Permission;
};
type List<T> = Endpoint<
  { cursor?: string; limit?: number; q?: string },
  Page<Row<T>>,
  "assigned"
>;
type Add<T> = Endpoint<Omit<T, "id">, Row<T>, "editor">;
type Edit<T> = Endpoint<Omit<T, "id">, Row<T>, "editor">;
type Remove = Endpoint<void, void, "editor">;
type Collection<K extends string, T> = Record<
  `GET /matters/:matter/${K}`,
  List<T>
> &
  Record<`POST /matters/:matter/${K}`, Add<T>> &
  Record<`PUT /matters/:matter/${K}/:id`, Edit<T>> &
  Record<`DELETE /matters/:matter/${K}/:id`, Remove>;

type Member = { userId: Id; name: string; admin: boolean };
type Grant = { userId: Id; role: Role };
type VersionInfo = {
  documentId: Id;
  name: string;
  number: number;
  pages: number | null;
  state: "pending" | "quarantined" | "ready" | "failed" | "withdrawn";
};
type DocumentInfo = { title: string; versions: Row<VersionInfo>[] };
type HearingInfo = { date: string; briefId: Id; outcome: Outcome | null };
type Activity = { description: string; entityId: Id };
type Review = {
  revisionId: Id;
  decision: "requested" | "returned" | "approved";
  note: string;
};
type MatterSummary = Details & { documentCount: number; pendingCount: number };
type Session = { firmId: Id; userId: Id; admin: boolean };
type Challenge = { challengeId: Id; expiresAt: string };
export type ApiError = {
  requestId: Id;
  code:
    | "validation"
    | "unauthenticated"
    | "forbidden"
    | "missing"
    | "conflict"
    | "version_mismatch"
    | "too_large"
    | "unsupported"
    | "unavailable_source"
    | "rate_limit"
    | "server";
  fields?: Record<string, string>;
};
export type Api = Collection<"checklist", Item> &
  Collection<"events", Fact> &
  Collection<"issues", Issue> &
  Collection<"authorities", Authority> & {
    "POST /pilot-requests": Endpoint<
      {
        name: string;
        email: string;
        city: string;
        practice: string;
        consent: true;
      },
      { receiptId: Id },
      "public"
    >;
    "POST /auth/start": Endpoint<{ email: string }, Challenge, "public">;
    "POST /auth/verify": Endpoint<
      { challengeId: Id; proof: string },
      Session,
      "challenge"
    >;
    "POST /auth/invitations": Endpoint<{ token: string }, Challenge, "invitee">;
    "GET /session": Endpoint<void, Session, "authenticated">;
    "DELETE /session": Endpoint<void, void, "authenticated">;
    "GET /members": Endpoint<{ cursor?: string }, Page<Row<Member>>, "admin">;
    "POST /invitations": Endpoint<
      { email: string },
      { invitationId: Id },
      "admin"
    >;
    "DELETE /members/:user": Endpoint<void, void, "admin">;
    "GET /matters": Endpoint<
      {
        q?: string;
        filter?: "scheduled" | "none" | "pending";
        cursor?: string;
      },
      Page<Row<MatterSummary>>,
      "authenticated"
    >;
    "POST /matters": Endpoint<Details, Row<MatterSummary>, "member">;
    "GET /matters/:matter": Endpoint<void, Row<MatterSummary>, "assigned">;
    "PATCH /matters/:matter": Endpoint<
      Partial<Details>,
      Row<MatterSummary>,
      "editor"
    >;
    "GET /matters/:matter/access": Endpoint<void, Grant[], "admin">;
    "PUT /matters/:matter/access/:user": Endpoint<
      { role: Role },
      Grant,
      "admin"
    >;
    "DELETE /matters/:matter/access/:user": Endpoint<void, void, "admin">;
    "GET /dashboard": Endpoint<
      { from: string; through: string },
      {
        counts: { matters: number; documents: number; pending: number };
        recent: Row<MatterSummary>[];
        hearings: Row<MatterSummary>[];
        activity: Row<Activity>[];
      },
      "authenticated"
    >;
    "GET /matters/:matter/activity": List<Activity>;
    "GET /matters/:matter/documents": List<DocumentInfo>;
    "DELETE /matters/:matter/documents/:document": Remove;
    "POST /matters/:matter/uploads": Endpoint<
      {
        documentId?: Id;
        name: string;
        bytes: number;
        mediaType: "application/pdf";
      },
      { versionId: Id; putUrl: string; expiresAt: string },
      "editor"
    >;
    "POST /matters/:matter/versions/:version/complete": Endpoint<
      void,
      Row<VersionInfo>,
      "editor"
    >;
    "GET /matters/:matter/versions/:version": Endpoint<
      void,
      Row<VersionInfo>,
      "assigned"
    >;
    "GET /matters/:matter/versions/:version/pages/:page": Endpoint<
      void,
      Blob,
      "assigned"
    >;
    "GET /matters/:matter/versions/:version/marks": List<Mark>;
    "POST /matters/:matter/versions/:version/marks": Add<Mark>;
    "DELETE /matters/:matter/versions/:version/marks/:id": Remove;
    "GET /matters/:matter/hearings": List<HearingInfo>;
    "POST /matters/:matter/hearings": Endpoint<
      { date: string },
      Row<HearingInfo>,
      "editor"
    >;
    "POST /matters/:matter/hearings/:hearing/outcomes": Endpoint<
      {
        outcome: Omit<Outcome, "id">;
        followUp?: Pick<Issue, "task" | "owner" | "due">;
      },
      {
        closed: Row<HearingInfo>;
        current: Row<HearingInfo>;
        followUp?: Row<Issue>;
      },
      "editor"
    >;
    "GET /matters/:matter/briefs/:brief": Endpoint<
      void,
      Row<Draft>,
      "assigned"
    >;
    "PUT /matters/:matter/briefs/:brief": Edit<Draft>;
    "GET /matters/:matter/briefs/:brief/revisions": List<Revision>;
    "POST /matters/:matter/briefs/:brief/revisions": Endpoint<
      { draftRevision: number },
      Row<Revision>,
      "editor"
    >;
    "POST /matters/:matter/briefs/:brief/revisions/:revision/comments": Endpoint<
      { text: string },
      Row<{ text: string }>,
      "editor" | "reviewer"
    >;
    "GET /matters/:matter/briefs/:brief/reviews": List<Review>;
    "POST /matters/:matter/briefs/:brief/reviews": Endpoint<
      Review,
      Row<Review>,
      "editor" | "reviewer"
    >;
  };
