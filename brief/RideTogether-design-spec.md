# RideTogether --- Product & UI Design Specification

> **Document:** `design.md`\
> **Product:** RideTogether (working name)\
> **Platform:** Android\
> **Product type:** Group motorcycle touring companion\
> **Design direction:** Dark premium, sporty, community-first\
> **Status:** MVP design specification\
> **Version:** 1.0

------------------------------------------------------------------------

## 1. Product Overview

RideTogether helps motorcycle communities coordinate group rides,
monitor riders in real time, and identify when a member may have fallen
behind.

The product is not intended to be a general-purpose navigation
replacement. Its primary value is **group ride coordination and rider
awareness**.

### Product promise

-   **Stay Together:** See where participating riders are during an
    active tour.
-   **Stay Connected:** Organize a ride through a shared touring room.
-   **Stay Aware:** Receive useful alerts when a rider becomes separated
    from the group.
-   **Remember Every Ride:** Review ride routes and statistics after the
    session.

### Target users

-   Motorcycle community members.
-   Touring organizers and group leaders.
-   Sweep riders / road captains.
-   Riders who regularly join organized group rides.

### Product roles

  -----------------------------------------------------------------------
  Role                                Responsibilities
  ----------------------------------- -----------------------------------
  Leader                              Creates the room, configures ride
                                      settings, starts and ends the
                                      session, monitors the group

  Sweep rider                         Helps monitor the rear of the group
                                      and supports separated riders

  Member                              Joins the room, shares location
                                      during the session, receives alerts
                                      and ride updates
  -----------------------------------------------------------------------

A user may hold different roles in different rooms. The room creator is
the default leader, but the leader should be able to assign a sweep
rider.

------------------------------------------------------------------------

## 2. Product Goals and Non-Goals

### MVP goals

1.  A user can create a private touring room.
2.  Other users can join using an invite code or link.
3.  Members can confirm readiness and location permissions before the
    ride.
4.  A any member can start and end a group ride.
5.  Participating members can share location during an active session.
6.  The group map shows member locations and connection freshness.
7.  The system can detect potential rider separation using configurable
    distance and duration thresholds.
8.  Members can review a completed ride summary and route.

### Not in MVP

-   Public social feed and user-generated posts.
-   Complex community administration.
-   Turn-by-turn navigation replacement.
-   In-app voice calls or group chat.
-   Competitive leaderboards.
-   AI route recommendations.
-   Monetization and subscriptions.

These can be evaluated after validating the core group tracking
experience.

------------------------------------------------------------------------

## 2.1 Equal-Member Product Rule

The MVP intentionally has **no leader, admin, captain, or sweep-rider hierarchy**. Every participant is a member with the same product role and visibility. Creating a room only creates the room; it does not grant extra authority.

For actions that affect the whole group (shared alert configuration, starting or ending a group session, changing shared destination), use a transparent shared flow. Do not design leader-only controls or imply that one member is in charge. If later research demonstrates a need for differentiated responsibilities, treat that as a separate product decision and validate it with the community first.

---

## 3. Information Architecture

### Primary navigation

Use a five-item bottom navigation:

1.  **Home** --- start a ride, create or join a room, see active ride.
2.  **Groups** --- rooms, invitations, room details and community
    groups.
3.  **Explore** --- discover routes and community rides (future-ready;
    keep MVP scope minimal).
4.  **History** --- personal and group ride history.
5.  **Profile** --- rider profile, motorcycle details, privacy and
    settings.

### Navigation behavior

-   During an active ride, the Live Group Map becomes the primary task
    surface.
-   Avoid encouraging users to browse unrelated sections while riding.
-   The active ride should remain accessible from a persistent in-app
    status indicator.
-   Ending a ride must require an explicit confirmation to prevent
    accidental termination.
-   A member must be able to leave a room without ending the ride for
    everyone.

### Screen inventory

  Area              Screen                                      Priority
  ----------------- ------------------------------------------- ----------
  Onboarding        Splash, onboarding, login/register          P0
  Permissions       Location explanation and permission setup   P0
  Home              Home dashboard                              P0
  Room              Create room, join room, room details        P0
  Lobby             Waiting lobby, invite members               P0
  Live ride         Live group map, rider detail, member list   P0
  Alerts            Separation alert, SOS confirmation          P0
  Ride completion   End ride confirmation, ride summary         P0
  History           Ride history, route detail                  P1
  Profile           Profile, motorcycle profile, settings       P1
  Community         Discover communities and events             P2

------------------------------------------------------------------------

## 4. Core User Journeys

### Journey A --- Create and start a group ride

1.  User opens Home.
2.  User selects **Create Room**.
3.  User enters room name and destination (destination is optional).
4.  User chooses room visibility and member limit.
5.  User configures separation alert distance and delay, or keeps
    sensible defaults.
6.  Room is created.
7.  User shares invite code/link with friends.
8.  Members join the waiting lobby.
9.  Leader checks member readiness and GPS status.
10. Leader assigns a sweep rider if available.
11. Leader starts the ride.
12. Members enter the Live Group Map and location sharing begins.

### Journey B --- Join a group ride

1.  User opens Home or Groups.
2.  User selects **Join Room**.
3.  User enters an invite code or opens an invite link.
4.  User sees room name, leader and ride details.
5.  User confirms joining.
6.  App explains location sharing and asks for required permission at
    the appropriate point.
7.  User appears in the lobby with a readiness status.
8.  Leader starts the ride.
9.  User enters the Live Group Map.

### Journey C --- Handle a separation alert

1.  Monitoring service detects a possible separation.
2.  The condition remains true for the configured delay.
3.  App displays an alert to the configured recipients.
4.  Any member can focus the map on the affected rider.
5.  Any member coordinates a safe regrouping point.
6.  When the rider is back within the recovery threshold for a stable
    period, the alert resolves.
7.  Alert is stored in the ride event history.

### Journey D --- Finish a ride

1.  Leader selects **End Ride**.
2.  App displays a confirmation with the room name and member count.
3.  Leader confirms.
4.  Location sharing for the session stops.
5.  App processes the route and ride metrics.
6.  Members can view the ride summary and history.

------------------------------------------------------------------------

## 5. Screen Specifications

### 5.1 Home Dashboard

**Purpose:** Make the next relevant action obvious.

**Content hierarchy:**

1.  Header: greeting, avatar and notification entry.
2.  Active ride card (only when user has an active session).
3.  Primary CTA: **Start a Ride**.
4.  Secondary actions: **Create Room** and **Join Room**.
5.  Upcoming community ride (can be omitted in the earliest MVP).
6.  Recent rides / monthly summary.

**Key states:**

-   New user with no ride history.
-   Returning user with recent rides.
-   User currently in a room lobby.
-   User participating in an active ride.
-   Location permission not yet granted.

**UX requirements:**

-   Primary CTA must be visually dominant.
-   Create and Join actions should be easy to distinguish.
-   Do not show an empty statistics card with meaningless zero values;
    use an onboarding prompt instead.

### 5.2 Create Room

**Purpose:** Let a leader create a room quickly without a long setup
process.

**Required fields:**

-   Room name.
-   Visibility: Private or Community (Community can be disabled until
    community features exist).

**Optional fields:**

-   Destination.
-   Description.
-   Maximum members.
-   Separation alert distance.
-   Separation alert delay.
-   Alert recipients (default: all active room members).

**Recommended defaults:**

-   Visibility: Private.
-   Alert distance: 2 km.
-   Alert delay: 60 seconds.
-   Alert recipients: All active room members.

These are starting defaults, not universal safety thresholds. The leader
can adjust them before starting the ride.

**UX requirements:**

-   Keep the basic form short.
-   Put advanced alert configuration in a clearly labeled expandable
    section.
-   Explain what the distance threshold measures.
-   Show a review state before room creation.
-   Generate a unique invite code and share link after successful
    creation.

### 5.3 Join Room

**Purpose:** Allow a member to join with minimal friction.

**Elements:**

-   Invite code input.
-   Paste invite link action.
-   Join button.
-   Room preview after a valid code is entered.

**Validation:**

-   Invalid code.
-   Expired invite.
-   Room full.
-   Room no longer accepting members.
-   User already joined.
-   Network unavailable.

Never reveal a private room's member locations before the user has
joined and the session's location-sharing rules have been accepted.

### 5.4 Touring Lobby

**Purpose:** Prepare the group before movement begins.

**Elements:**

-   Room name and destination.
-   Invite code and share action.
-   Member count.
-   Member list with role and readiness.
-   GPS permission status.
-   Shared member controls.
-   Start Ride button.

**Member statuses:**

-   Ready.
-   Permission needed.
-   GPS unavailable.
-   Connection issue.
-   Not ready.

**Leader actions:**

-   Invite members.
-   Assign or change sweep rider.
-   Remove a member.
-   Edit ride alert settings.
-   Start ride.

**Start condition:**

The leader may start when the the initiating member's own location is available and the
required session setup is complete. Other members with GPS issues should
be clearly flagged; do not silently represent them as actively tracked.

### 5.5 Live Group Map

**Purpose:** Provide a quick, glanceable overview of the group during a
ride.

**Layout:**

-   Top bar: room name, member count and connection state.
-   Map: dominant area of the screen.
-   Map controls: recenter, zoom and map layer.
-   Bottom sheet: rider list and group status.
-   Persistent safety actions: SOS and End Ride (leader only for ending
    the whole session).

**Map markers:**

-   Leader.
-   Sweep rider.
-   Member.
-   Selected / alerting rider.
-   Last-known position when location is stale.

Use distinct shapes or labels as well as color so status is not
communicated by color alone.

**Rider list fields:**

-   Name.
-   Role.
-   Distance from selected reference rider or group reference.
-   Status.
-   Last location update time.

**Interactions:**

-   Tap a marker to open a compact rider detail.
-   Tap a rider in the list to focus the map on them.
-   Recenter returns the map to the group overview.
-   Expand the bottom sheet to inspect all members.
-   Selecting an alert focuses the affected rider and shows the alert
    context.

**Map states:**

-   All riders connected.
-   One or more riders have stale location.
-   GPS signal weak.
-   Network disconnected.
-   Rider potentially separated.
-   Rider rejoined.
-   Session paused or ended.

**Important:** Do not imply that a stale last-known location is live.
Always show the age of the last update.

### 5.6 Rider Detail

**Purpose:** Explain the selected member's current tracking state.

**Content:**

-   Name and role.
-   Last known location.
-   Last update time.
-   Connection state.
-   Separation status.
-   Distance from the configured reference.
-   Focus on map action.

Do not show sensitive personal information that is not required for the
ride.

### 5.7 Separation Alert

**Purpose:** Notify the right people without creating unnecessary
distraction.

**Alert levels:**

-   **Warning:** Possible separation; condition is being evaluated.
-   **Critical:** Separation condition has persisted beyond the
    configured delay.
-   **Recovered:** Rider has returned within the recovery threshold for
    a stable period.

**Alert content:**

-   Affected rider name.
-   Distance and reference point.
-   Time since last reliable update.
-   Alert status.
-   Action to view rider on map.

**Notification behavior:**

-   Use concise push notification text.
-   Use in-app banners and an alert history.
-   Optional voice announcement can be considered after MVP validation.
-   Avoid repeated notifications for the same unresolved event; use
    cooldown and escalation rules.
-   Do not ask a moving rider to read or interact with a complex screen.

### 5.8 Emergency SOS

**Purpose:** Let a rider request help.

**MVP behavior:**

-   A deliberate SOS action.
-   Confirmation or press-and-hold interaction to reduce accidental
    triggers.
-   Notify leader and configured emergency contacts.
-   Include last known location and its timestamp.
-   Clearly show whether the SOS was sent successfully.

SOS is not a substitute for emergency services. The app must not imply
that help has been dispatched unless an actual emergency service
integration exists.

### 5.9 Ride Summary

**Purpose:** Give the group a useful record after the session.

**Metrics:**

-   Total distance.
-   Ride duration.
-   Moving duration, if reliably calculated.
-   Average speed and maximum speed, if collected and validated.
-   Route overview.
-   Stops.
-   Group members.
-   Separation events.

**Actions:**

-   View route.
-   Share summary.
-   Open ride history.

Avoid presenting inaccurate speed or duration values as authoritative.
Explain gaps caused by GPS or connectivity loss.

### 5.10 Settings

**MVP settings:**

-   Separation alert distance.
-   Separation alert delay.
-   Alert recipients (default: all active room members).
-   Notification sound and vibration.
-   Location sharing explanation.
-   Privacy controls.
-   Emergency contacts.
-   Battery and background tracking guidance.

------------------------------------------------------------------------

## 6. Separation Detection --- Product Rules

Distance alerts are the product's key differentiator. They must be
designed to avoid false alarms and misleading status.

### Recommended MVP model

Use a configurable distance threshold combined with a persistence
duration.

Example default configuration:

-   Distance threshold: 2 km.
-   Persistence duration: 60 seconds.
-   Recovery threshold: a smaller distance than the alert threshold.
-   Recovery persistence: a short stable period before resolving the
    alert.

The exact defaults should be tested with real groups and different road
conditions.

### Reference strategy

Do not rely exclusively on distance from the leader. A group can
naturally stretch out, take different lanes, or stop at traffic lights.

For MVP:

1.  Allow the leader to be the default reference.
2.  Support assigning a sweep rider.
3.  Show distance relative to the selected reference.
4.  Clearly label the reference used.
5.  Consider route direction and recent movement where reliable data is
    available.
6.  Treat inaccurate or stale GPS as a tracking-quality issue, not
    automatically as a separation event.

### Detection states

`NORMAL → POSSIBLE_SEPARATION → ALERT_ACTIVE → RECOVERING → RESOLVED`

The monitoring engine should:

-   Ignore invalid or stale location samples.
-   Account for GPS accuracy where available.
-   Require the threshold to persist before triggering.
-   Apply a cooldown to prevent repeated alerts.
-   Resolve only after stable recovery.
-   Record alert start, resolution and relevant tracking-quality
    metadata.

### Example event

A member exceeds the configured threshold from the selected reference.
The condition persists for the configured delay. The leader receives a
separation alert and can focus the map on the member. The alert resolves
after the member returns within the recovery threshold for the required
stable period.

------------------------------------------------------------------------

## 7. Visual Design System

### Design principles

1.  Dark-first interface.
2.  High contrast and readable typography.
3.  Orange reserved for primary actions and important highlights.
4.  Map remains the visual priority during an active ride.
5.  Status must never depend on color alone.
6.  Controls should be large enough for safe use while stationary.
7.  Avoid dense dashboards and decorative effects that compete with map
    information.

### Color tokens

  Token                      Hex         Usage
  -------------------------- ----------- -------------------------------
  `color.background`         `#0B0D10`   App background
  `color.surface`            `#15191F`   Cards and sheets
  `color.surface.elevated`   `#202630`   Elevated panels
  `color.primary`            `#FF6B2C`   Primary CTA and highlights
  `color.success`            `#22C55E`   Ready / connected / recovered
  `color.warning`            `#FBBF24`   Caution / possible separation
  `color.danger`             `#EF4444`   Critical alert / SOS
  `color.text.primary`       `#F5F6F7`   Main text
  `color.text.secondary`     `#A1A8B3`   Supporting text
  `color.border`             `#2A313B`   Dividers and outlines

Do not hardcode these values throughout the implementation. Define
semantic design tokens and map them to Android theme resources.

### Typography

Use a clean Android-compatible sans-serif typeface.

  Style              Size Weight     Usage
  ----------- ----------- ---------- ------------------------
  Display           28 sp Bold       Key ride metric
  Heading 1         24 sp Bold       Screen title
  Heading 2         20 sp SemiBold   Section title
  Heading 3         16 sp SemiBold   Card title
  Body              14 sp Normal     Main content
  Label             12 sp Medium     Metadata
  Caption       11--12 sp Normal     Supporting information

Use tabular numerals for timers, distance and speed values where
supported.

### Spacing

Use a 4 dp base spacing system.

  Token          Value
  ------------ -------
  `space.1`       4 dp
  `space.2`       8 dp
  `space.3`      12 dp
  `space.4`      16 dp
  `space.5`      20 dp
  `space.6`      24 dp
  `space.8`      32 dp
  `space.10`     40 dp

### Shape and elevation

-   Cards: 16 dp radius.
-   Buttons: 12--16 dp radius.
-   Input fields: 12 dp radius.
-   Bottom sheets: 24 dp top radius.
-   Use subtle tonal elevation rather than heavy shadows.
-   Use borders sparingly to separate surfaces.

### Components

Build reusable components:

-   Primary button.
-   Secondary button.
-   Icon button.
-   Text field.
-   Invite code field.
-   Status badge.
-   Rider list item.
-   Room card.
-   Ride metric card.
-   Alert banner.
-   Permission status row.
-   Bottom navigation item.
-   Map marker.
-   Confirmation dialog.
-   Expandable bottom sheet.

### Iconography

Use consistent outline icons. Use text labels for important actions.
Avoid relying on unfamiliar icons alone for safety-critical actions.

------------------------------------------------------------------------

## 8. Android UX and Accessibility Requirements

### Touch and readability

-   Target at least 48 dp touch areas for interactive controls.
-   Respect Android system insets and edge-to-edge layout.
-   Support font scaling.
-   Maintain strong contrast in dark mode.
-   Provide labels for screen readers.
-   Do not use color as the only status indicator.

### Riding safety

-   Assume the user may be moving when the Live Map is visible.
-   Prioritize glanceable information.
-   Keep critical notifications short.
-   Avoid modal flows that require reading or typing while moving.
-   Encourage setup, configuration and interaction before the ride or
    after stopping.
-   Do not present the phone screen as something the rider should
    continuously watch.
-   Recommend a safe stop before detailed interaction.

### Permissions

Explain the purpose before requesting permissions.

-   Foreground location is needed to show the rider's location.
-   Background location may be needed to continue tracking when the app
    is not visible.
-   Notification permission is needed for timely alerts.
-   Explain how location is shared, with whom, and when sharing stops.

Request permissions contextually and follow current Android permission
requirements. Do not request all permissions at first launch without
explanation.

### Tracking transparency

-   Show a persistent, clear indication when a ride is recording.
-   Provide an obvious way to stop sharing or leave a session.
-   Stop session location sharing when the user leaves or the session
    ends, according to the product's stated rules.
-   Show when location is unavailable or stale.
-   Never silently imply that tracking is active when it is not.

------------------------------------------------------------------------

## 9. Technical Product Considerations

This section is implementation guidance, not a fixed architecture
mandate.

  Layer                 Suggested technology
  --------------------- -----------------------------
  Android app           Kotlin + Jetpack Compose
  Maps                  Google Maps SDK
  Location              Fused Location Provider
  Background tracking   Android foreground service
  Backend API           Node.js / NestJS
  Database              PostgreSQL + PostGIS
  Real-time updates     WebSocket
  Push notifications    Firebase Cloud Messaging
  Authentication        Firebase Auth or equivalent

### Core data entities

-   `User`
-   `RiderProfile`
-   `Motorcycle`
-   `TouringRoom`
-   `RoomMember`
-   `RideSession`
-   `LocationSample`
-   `SeparationAlert`
-   `RideEvent`
-   `EmergencyContact`
-   `SOSRequest`

### Important engineering considerations

-   Use server timestamps for event ordering.
-   Store location accuracy and sample timestamp.
-   Throttle location updates based on movement, accuracy, battery and
    network conditions.
-   Avoid sending unnecessarily frequent GPS updates.
-   Handle reconnects and out-of-order location samples.
-   Distinguish offline, stale location and stationary states.
-   Use access control so only authorized room members can view session
    locations.
-   Define data retention and deletion policies for location history.
-   Test battery consumption on real Android devices.
-   Verify foreground service and background location behavior against
    current Android versions and Play policy.

------------------------------------------------------------------------

## 10. MVP Acceptance Criteria

### Room management

-   [ ] User can create a private room.
-   [ ] User can share an invite code or link.
-   [ ] Another user can join using a valid invite.
-   [ ] Invalid, expired and full-room states are handled.
-   [ ] All members are displayed with equal status; no leader or sweep-rider roles are shown.

### Lobby

-   [ ] Joined members appear in the lobby.
-   [ ] Readiness and permission states are visible.
-   [ ] Any eligible member can initiate the shared session under the agreed room rules.
-   [ ] Members receive the session-start state.

### Live tracking

-   [ ] Active members appear on the map.
-   [ ] Location freshness is visible.
-   [ ] Stale and unavailable locations are clearly differentiated.
-   [ ] User can select a member and focus the map.
-   [ ] Tracking recovers after temporary network loss.

### Separation alerts

-   [ ] Members can configure shared alert thresholds through the equal-participant settings flow.
-   [ ] Alert requires a persistent condition.
-   [ ] Invalid or stale GPS samples do not create false separation
    alerts.
-   [ ] Alert recipients follow room settings.
-   [ ] Repeated notifications are controlled.
-   [ ] Recovery is detected and recorded.

### Ride completion

-   [ ] Any member can request to end the shared ride; the app follows the agreed group-session end rule and clearly notifies everyone.
-   [ ] Session location sharing stops according to the product rules.
-   [ ] Ride summary is generated.
-   [ ] Ride appears in history.

### Privacy and safety

-   [ ] Location sharing is clearly disclosed.
-   [ ] Only authorized members can view active room locations.
-   [ ] User can see when tracking is active.
-   [ ] SOS does not claim emergency services have been contacted unless
    integrated.
-   [ ] App remains transparent when GPS or network is unavailable.

------------------------------------------------------------------------

## 11. Suggested Design and Development Sequence

### Design phase

1.  Establish color, typography, spacing and component tokens.
2.  Design Home Dashboard.
3.  Design Create Room and Join Room.
4.  Design Touring Lobby.
5.  Design Live Group Map and rider bottom sheet.
6.  Design separation alert states.
7.  Design Ride Summary.
8.  Prototype the complete group touring journey.
9.  Validate with motorcycle community members.

### Development phase

1.  Authentication and rider profile.
2.  Room creation and membership.
3.  Lobby and role management.
4.  Location permission and tracking foundation.
5.  Live map and real-time location.
6.  Separation detection engine.
7.  Push notifications.
8.  Ride completion and history.
9.  Field testing with a small group of riders.

### Validation metrics

-   Time required to create and join a room.
-   Percentage of members who successfully enter an active session.
-   Location update freshness during a ride.
-   False-positive separation alert rate.
-   Time from a valid separation event to notification delivery.
-   Battery consumption per hour of tracking.
-   Percentage of rides completed with a saved summary.

------------------------------------------------------------------------

## 12. Product North Star

**A touring group should be able to start a ride, understand where its
members are, identify a rider who may be separated, and finish with a
reliable ride record --- without adding unnecessary distraction while
riding.**

The MVP should optimize for reliability, clarity and safety before
adding social features or advanced navigation.
