package com.lovemyfreetime.billiardstrainer;

import java.util.Objects;

final class CuePlayInviteRouteChecks {
    private static final String TOKEN = "Abcdef_1234567890-ZxYQ";
    public static void main(String[] args) {
        String cap = TOKEN + ".public-v1";
        String expected = CuePlayInviteRoute.SITE + "index.html?train=1#invite=" + cap;
        check(expected, CuePlayInviteRoute.SITE + "j/#invite=" + cap);
        check(expected, "billiardstrainer://cue-play/" + cap);
        check(null, "https://wrong.example/billiards-trainer/j/#invite=" + cap);
        check(null, "https://lovemyfreetime.github.io:9443/billiards-trainer/j/#invite=" + cap);
        check(null, CuePlayInviteRoute.SITE + "j/#invite=bad");
        check(null, "billiardstrainer://cue-play/%2F" + cap);
        check(null, "billiardstrainer://cue-play/" + cap + "?target=https://wrong.example");
        System.out.println("Android Cue Play invite route and invalid input checks passed.");
    }
    private static void check(String expected, String address) {
        if (!Objects.equals(expected, CuePlayInviteRoute.trainerUrl(address))) throw new AssertionError(address);
    }
}
