// 订阅列表组件
import {
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  List,
  ListItem,
  ListItemText,
  Paper,
  Chip,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import type { SubscriptionInfo } from "../types";

interface SubscriptionsListProps {
  subscriptions: SubscriptionInfo[];
  onRefresh: () => Promise<void>;
  loading: boolean;
}

const SubscriptionsList = ({
  subscriptions,
  onRefresh,
  loading,
}: SubscriptionsListProps) => {
  const handleRefresh = async () => {
    await onRefresh();
  };

  return (
    <Card elevation={3}>
      <CardContent>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 2,
          }}
        >
          <Typography variant="h5" component="h2">
            📋 所有订阅列表
          </Typography>
          <Chip
            label={`共 ${subscriptions.length} 个`}
            color="primary"
            size="small"
          />
        </Box>

        <Button
          variant="contained"
          color="primary"
          startIcon={<RefreshIcon />}
          onClick={handleRefresh}
          disabled={loading}
          sx={{ mb: 2 }}
        >
          {loading ? "加载中..." : "刷新列表"}
        </Button>

        <Paper
          sx={{
            maxHeight: 400,
            overflow: "auto",
            bgcolor: "grey.50",
          }}
        >
          {subscriptions.length === 0 ? (
            <Box sx={{ p: 4, textAlign: "center", color: "text.secondary" }}>
              暂无订阅
            </Box>
          ) : (
            <List>
              {subscriptions.map((sub) => (
                <ListItem
                  key={sub.identifier}
                  sx={{
                    bgcolor: "background.paper",
                    mb: 0.5,
                    borderRadius: 1,
                    borderLeft: 3,
                    borderColor: "primary.main",
                  }}
                >
                  <ListItemText
                    primary={
                      <Typography
                        component="code"
                        sx={{
                          fontFamily: "monospace",
                          color: "primary.main",
                          fontWeight: 600,
                        }}
                      >
                        {sub.identifier}
                      </Typography>
                    }
                    secondary={
                      <>
                        {sub.user_agent && (
                          <>
                            <Typography variant="body2" color="text.secondary">
                              浏览器: {sub.user_agent.substring(0, 60)}...
                            </Typography>
                          </>
                        )}
                        <Typography variant="body2" color="text.secondary">
                          创建时间:{" "}
                          {new Date(sub.created_at).toLocaleString("zh-CN")}
                        </Typography>
                      </>
                    }
                  />
                </ListItem>
              ))}
            </List>
          )}
        </Paper>
      </CardContent>
    </Card>
  );
};

export default SubscriptionsList;
