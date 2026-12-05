package com.planora.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {
        "planora.cors.allowed-origins=http://localhost:5173,https://*.vercel.app"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CorsPreflightIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void corsPreflight_allowsConfiguredVercelPreviewOriginPatternsAndBlocksUnknownOrigins() throws Exception {
        mockMvc.perform(options("/api/plans")
                        .header("Origin", "https://planora-git-main-demo.vercel.app")
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "Authorization,Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "https://planora-git-main-demo.vercel.app"))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));

        mockMvc.perform(options("/api/plans")
                        .header("Origin", "https://untrusted-origin.example.com")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }
}
