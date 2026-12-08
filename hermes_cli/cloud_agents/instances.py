"""The Webapp's Hermes Cloud mode on a Hermes Cloud machine: the signed-in user's agents.

A Cloud machine's own Nous login is its bootstrap session, which Nous Portal never lets reach the
owner's other agents (:func:`state.refuse_on_cloud_machine`). The person using the Webapp is signed
in, though: the browser holds their Portal sign-in to this agent, and the Portal lists their agents
for it. So the list is read with that sign-in, per request, and never stored. It only names the
agents and their addresses: opening one takes the browser there, where the Portal signs the user in.
No machine pass is minted, so this machine never holds a key to another one.
"""

from __future__ import annotations

from typing import Any, Optional

from hermes_cli.cloud_agents import accounts, portal
from hermes_cli.cloud_agents.portal import CloudAgentsError


def list_for_user(user_token: str, self_id: Optional[str]) -> dict[str, Any]:
    """``{instances, org, portalBaseUrl}`` for the user whose Portal sign-in *user_token* is;
    *self_id* (this machine's own id) is flagged ``self``. Raises :class:`CloudAgentsError`."""
    if not user_token:
        raise portal.signin_required("Sign in to see your other Hermes Cloud agents.")
    base = accounts.portal_base_url()
    found = portal.discover(portal.Session(token=user_token, portal=base))
    if found.get("needsOrgSelection"):
        # The sign-in is pinned to this agent's team, so the Portal never asks; refuse rather
        # than list another team's agents.
        raise CloudAgentsError("Nous Portal asked which team to list.", 502, "portal_error")
    instances = [{"id": agent["id"], "name": agent["name"], "status": agent["status"],
                  "isSleeping": agent["isSleeping"], "url": agent["dashboardUrl"],
                  "self": agent["id"] == self_id}
                 for agent in found["agents"]]
    return {"instances": instances, "org": found["org"], "portalBaseUrl": base}
