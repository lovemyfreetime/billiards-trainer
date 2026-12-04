package com.lovemyfreetime.billiardstrainer;

import java.net.URI;
import java.util.regex.Pattern;

final class CuePlayInviteRoute {
    static final String SITE = "https://lovemyfreetime.github.io/billiards-trainer/";
    private static final Pattern CAPABILITY =
        Pattern.compile("[A-Za-z0-9_-]{22}(?:\\.(?:public-v1|nearby-v1|[A-Za-z0-9_-]{22}))?");

    private CuePlayInviteRoute() {}

    static String trainerUrl(String address) {
        if (address == null || address.length() > 300) return null;
        try {
            URI uri = URI.create(address);
            if (uri.getRawUserInfo() != null || uri.getRawQuery() != null) return null;
            String capability;
            if ("https".equals(uri.getScheme())
                    && "lovemyfreetime.github.io".equalsIgnoreCase(uri.getHost())
                    && (uri.getPort() == -1 || uri.getPort() == 443)
                    && ("/billiards-trainer/j/".equals(uri.getRawPath()) || "/billiards-trainer/j/index.html".equals(uri.getRawPath()))) {
                String fragment = uri.getRawFragment();
                if (fragment == null || !fragment.startsWith("invite=")) return null;
                capability = fragment.substring(7);
            } else if ("billiardstrainer".equals(uri.getScheme()) && "cue-play".equals(uri.getHost())
                    && uri.getPort() == -1 && uri.getRawFragment() == null && uri.getRawPath() != null
                    && uri.getRawPath().startsWith("/")) {
                capability = uri.getRawPath().substring(1);
            } else return null;
            return CAPABILITY.matcher(capability).matches() ? SITE + "index.html?train=1#invite=" + capability : null;
        } catch (IllegalArgumentException invalid) {
            return null;
        }
    }
}
