// 操作日志组件
import { Card, CardContent, Typography, Box } from "@mui/material";
import type { LogEntry } from "../types";

interface ActivityLogProps {
  logs: LogEntry[];
}

const ActivityLog = ({ logs }: ActivityLogProps) => {
  return (
    <Card elevation={3}>
      <CardContent>
        <Typography variant="h5" component="h2" gutterBottom>
          📝 操作日志
        </Typography>

        <Box
          sx={{
            bgcolor: "#1e1e1e",
            color: "#d4d4d4",
            p: 2,
            borderRadius: 1,
            maxHeight: 400,
            overflow: "auto",
            fontFamily: "monospace",
            fontSize: "0.875rem",
            lineHeight: 1.8,
          }}
        >
          {logs.length === 0 ? (
            <Box sx={{ color: "grey.500" }}>暂无日志...</Box>
          ) : (
            logs.map((log) => (
              <Box key={log.id} sx={{ mb: 0.5 }}>
                <Box
                  component="span"
                  sx={{
                    color: "#4ec9b0",
                    mr: 1,
                  }}
                >
                  [{log.timestamp.toLocaleTimeString()}]
                </Box>
                <Box
                  component="span"
                  sx={{
                    color:
                      log.type === "success"
                        ? "#4ec9b0"
                        : log.type === "error"
                        ? "#f48771"
                        : log.type === "warning"
                        ? "#dcdcaa"
                        : "#d4d4d4",
                  }}
                >
                  {log.message}
                </Box>
              </Box>
            ))
          )}
        </Box>
      </CardContent>
    </Card>
  );
};

export default ActivityLog;
