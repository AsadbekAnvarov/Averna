import { beforeEach,describe,it,expect,vi } from "vitest";
const m=vi.hoisted(()=>({list:vi.fn(),count:vi.fn(),create:vi.fn(),update:vi.fn(),read:vi.fn()}));
vi.mock("@/lib/db",()=>({db:{user:{findMany:async()=>[]},financeLead:{findUnique:m.read,findMany:m.list,count:m.count,createMany:m.create,updateMany:m.update}}}));
import { leadVersion } from "@/lib/admissions-progress";
import { leadCommand,listAdminLeads,mutateAdminLead } from "@/lib/admin-leads";
const add={action:"ADD_LEAD" as const,id:"b2b81d80-54f1-48cd-8089-c44992723611",fullName:"Sample",phone:"1234567",groupName:"Group",appointmentDate:"2026-11-03",note:"Trial"};
beforeEach(()=>{vi.resetAllMocks();m.list.mockResolvedValue([]);m.count.mockResolvedValue(0);m.create.mockResolvedValue({count:1});m.update.mockResolvedValue({count:1});});
describe("admissions is independent from accounting",()=>{
 it("accepts contacts without any fee, account or money field",()=>expect(leadCommand.safeParse(add).success).toBe(true));
 it("rejects monetary commands and monetary metadata",()=>{expect(leadCommand.safeParse({...add,monthlyFee:"10000"}).success).toBe(false);expect(leadCommand.safeParse({action:"POST_ENTRY"}).success).toBe(false)});
 it("validates calendar dates",()=>{expect(leadCommand.safeParse({...add,appointmentDate:"2026-02-30"}).success).toBe(false);expect(leadCommand.safeParse({...add,appointmentDate:""}).success).toBe(true)});
 it("reads bounded contact fields only",async()=>{await listAdminLeads();expect(m.list.mock.calls[0][0]).toMatchObject({take:20,select:{fullName:true,phone:true}});expect(m.list.mock.calls[0][0]).not.toHaveProperty("include");});
 it("uses an exact count and can reach the last page",async()=>{
  m.count.mockResolvedValue(201);
  m.list.mockResolvedValue([{id:"oldest",createdAt:new Date(),appointmentAt:null}]);
  const x=await listAdminLeads(undefined,{q:"",stage:"ALL",page:11});
  expect(x.leads).toHaveLength(1);
  expect(x).toMatchObject({matched:201,pages:11,filters:{page:11}});
  expect(m.list).toHaveBeenCalledWith(expect.objectContaining({skip:200,take:20,orderBy:[{createdAt:"desc"},{id:"desc"}]}));
 });
 it("retries create idempotently without generating accounts or invoices",async()=>{await mutateAdminLead(add);expect(m.create.mock.calls[0][0]).toMatchObject({skipDuplicates:true,data:[{id:add.id,fullName:"Sample",phone:"1234567"}]});});
 it("guards CRM changes using the reviewed state and never writes account or payment fields",async()=>{
  const row={id:"lead",status:"NEW",appointmentAt:null,note:null};
  m.read.mockResolvedValue(row);
  const cmd={action:"UPDATE_LEAD" as const,id:"lead",version:leadVersion(row)};
  expect(await mutateAdminLead({...cmd,status:"TRIAL"})).toBe(false);
  expect(m.update).not.toHaveBeenCalled();
  expect(await mutateAdminLead({...cmd,status:"LOST"})).toBe(true);
  expect(m.update).toHaveBeenCalledWith({where:row,data:{status:"LOST",note:expect.any(String)}});
 });
});
