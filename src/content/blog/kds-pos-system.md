---
title: "From kiosk to kitchen at Angel’s Kitchen"
description: "How I connected ordering screens and a live kitchen display with React, Express and Socket.IO."
pubDate: 2026-01-05
tags: ["React", "Node.js", "Socket.IO"]
---

## One order across three screens

A customer ordering six empanadas wants to see the flavors, the price and a way to pay. A cook needs quantities and a clear signal that a new ticket has arrived. For Angel’s Kitchen, I built separate views around the same order.

The storefront supports online orders. A React kiosk handles in-store ordering. Both connect to the Express backend, which integrates with Square for payments and keeps order records in MongoDB.

## Getting a ticket onto the kitchen display

Polling every few seconds would mean sending requests even when the restaurant is quiet. I used Socket.IO to push changes to the React kitchen display. During a rush the cook can stay on the same screen as new orders arrive.

Try following [the sample ticket](/#angels-kitchen) from the kiosk to ready. The order number stays in place, while the ticket moves one step at a time. On the real screen, a cook can see what to do next without opening a separate menu.

## What happens after a disconnect?

A live connection introduces a failure mode. If a tablet loses Wi-Fi while another station marks an order ready, reconnecting alone can leave the original screen showing stale information.

The durable order record is the reference point. A useful recovery test is to disconnect one display, change the order on a second device and reconnect the first. Check that both displays agree and that the kitchen still has exactly one ticket for that order.
