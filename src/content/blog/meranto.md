---
title: "Why Meranto separates available cash from your balance"
description: "How I model card payments and upcoming bills in a personal finance app that works offline."
pubDate: 2026-12-21
tags: ["TypeScript", "Expo", "SQLite"]
---

## One balance, two questions

Imagine checking your phone before buying a new pair of shoes. Your accounts hold $2,100. Rent is due tomorrow and a $120 card payment is scheduled for Friday. The bank balance answers how much you have right now. It takes a second calculation to decide whether the shoes fit this month.

In the [interactive example](/#projects), I reserve $720 for rent and $120 for the card bill. That leaves **$1,260 available**. Switching to committed spending shows where the other $840 went.

## Counting a card purchase once

A purchase and a card payment tell different stories. Suppose I buy a $60 jacket in three equal installments. The purchase creates a commitment. Each installment adds $20 to a statement. Paying that statement moves money from my account to settle debt. Recording the payment as another purchase would inflate spending.

I keep those rules in a TypeScript domain layer separate from the React Native screens. That gives me a place to check what happens across statement dates without having to tap through a month of activity on a phone.

## Keeping the arithmetic local

I store money in integer minor units with a currency attached. For a $10 purchase split three ways, a valid distribution is 334, 333 and 333 cents. Three rounded amounts of 333 would quietly lose a cent. The invariant I care about is simple. The parts must add up to the purchase in the original currency.

The Expo app keeps its ledger in SQLite. A new expense can be saved on the train without a network connection. The trade-off is that local records need a backup strategy, so export and restore are part of the product too.
